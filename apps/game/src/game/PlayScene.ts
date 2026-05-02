import Phaser from "phaser";
import { ENEMIES, FIRST_LEVEL, ASSET_KEYS, TOWERS, type EnemyKind, type Point, type TowerKind } from "@lastlight/content";
import { gameEvents, type GameCommand } from "./events";
import type { GameCallbacks, GameUiState } from "./types";

type EnemyActor = {
  id: number;
  kind: EnemyKind;
  sprite: Phaser.GameObjects.Image;
  hp: number;
  pathIndex: number;
  progress: number;
  slowUntil: number;
  slowFactor: number;
};

type TowerActor = {
  kind: TowerKind;
  spotId: string;
  sprite: Phaser.GameObjects.Image;
  cooldown: number;
};

type SpawnTask = {
  at: number;
  enemy: EnemyKind;
};

export class PlayScene extends Phaser.Scene {
  private callbacks?: GameCallbacks;
  private life = FIRST_LEVEL.startLife;
  private light = FIRST_LEVEL.startLight;
  private wave = 0;
  private selectedTower: TowerKind = "beacon";
  private speed: 1 | 2 | 4 = 1;
  private message = FIRST_LEVEL.intro;
  private enemies: EnemyActor[] = [];
  private towers: TowerActor[] = [];
  private spawnTasks: SpawnTask[] = [];
  private spawnClock = 0;
  private nextEnemyId = 1;
  private waveRunning = false;
  private ended = false;
  private pathGraphics?: Phaser.GameObjects.Graphics;
  private rangeGraphics?: Phaser.GameObjects.Graphics;

  constructor(callbacks?: GameCallbacks) {
    super("play");
    this.callbacks = callbacks;
  }

  create(): void {
    this.resetState();
    this.drawWorld();
    this.bindCommands();
    this.emitState();
  }

  update(_time: number, delta: number): void {
    if (this.ended || this.scene.isPaused()) {
      return;
    }

    const dt = (delta / 1000) * this.speed;
    this.updateSpawns(delta * this.speed);
    this.updateEnemies(dt);
    this.updateTowers(delta * this.speed);
    this.checkWaveComplete();
  }

  private bindCommands(): void {
    gameEvents.removeAllListeners();
    gameEvents.on("selectTower", (command: GameCommand) => {
      if (command.type === "selectTower") {
        this.selectedTower = command.tower;
        this.message = TOWERS[command.tower].description;
        this.emitState();
        this.drawRanges();
      }
    });
    gameEvents.on("startWave", () => this.startWave());
    gameEvents.on("togglePause", () => {
      if (this.scene.isPaused()) {
        this.scene.resume();
      } else {
        this.scene.pause();
      }
      this.emitState();
    });
    gameEvents.on("setSpeed", (command: GameCommand) => {
      if (command.type === "setSpeed") {
        this.speed = command.speed;
        this.emitState();
      }
    });
    gameEvents.on("restart", () => this.scene.restart());
  }

  private resetState(): void {
    this.life = FIRST_LEVEL.startLife;
    this.light = FIRST_LEVEL.startLight;
    this.wave = 0;
    this.selectedTower = "beacon";
    this.speed = 1;
    this.message = FIRST_LEVEL.intro;
    this.enemies = [];
    this.towers = [];
    this.spawnTasks = [];
    this.spawnClock = 0;
    this.waveRunning = false;
    this.ended = false;
  }

  private drawWorld(): void {
    this.cameras.main.setBackgroundColor("#081013");
    this.add.image(640, 82, ASSET_KEYS.environment.skyline).setDisplaySize(1280, 214).setAlpha(0.82);
    this.add.image(640, 215, ASSET_KEYS.environment.sea).setDisplaySize(1280, 230).setAlpha(0.88);
    this.add.image(640, 365, ASSET_KEYS.environment.walls).setDisplaySize(1280, 250);
    this.add.image(640, 610, ASSET_KEYS.environment.foreground).setDisplaySize(1280, 230);

    const lighthouse = this.add.image(1160, 252, ASSET_KEYS.towers.lighthouse).setScale(0.52).setDepth(8);
    lighthouse.setTint(0xffe1a5);
    this.add.circle(1160, 245, 88, 0xffc45f, 0.12).setDepth(7);

    this.pathGraphics = this.add.graphics().setDepth(3);
    this.pathGraphics.lineStyle(34, 0x182b2e, 0.86);
    this.pathGraphics.beginPath();
    const [start, ...points] = FIRST_LEVEL.path;
    this.pathGraphics.moveTo(start.x, start.y);
    for (const point of points) {
      this.pathGraphics.lineTo(point.x, point.y);
    }
    this.pathGraphics.strokePath();
    this.pathGraphics.lineStyle(5, 0xd8b164, 0.28);
    this.pathGraphics.strokePath();

    for (const spot of FIRST_LEVEL.buildSpots) {
      const ring = this.add.circle(spot.x, spot.y, 34, 0x0f191b, 0.78).setStrokeStyle(2, 0xd8b164, 0.56).setDepth(9);
      ring.setInteractive({ useHandCursor: true });
      ring.on("pointerdown", () => this.buildTower(spot.id));
      this.add.circle(spot.x, spot.y, 5, 0xf4d38c, 0.72).setDepth(10);
    }

    this.rangeGraphics = this.add.graphics().setDepth(6);
    this.drawRanges();
  }

  private drawRanges(): void {
    this.rangeGraphics?.clear();
    const config = TOWERS[this.selectedTower];
    for (const spot of FIRST_LEVEL.buildSpots) {
      if (this.towers.some((tower) => tower.spotId === spot.id)) {
        continue;
      }
      this.rangeGraphics?.lineStyle(1, 0xe7c573, 0.15);
      this.rangeGraphics?.strokeCircle(spot.x, spot.y, config.range);
    }
  }

  private buildTower(spotId: string): void {
    if (this.ended || this.towers.some((tower) => tower.spotId === spotId)) {
      return;
    }

    const spot = FIRST_LEVEL.buildSpots.find((item) => item.id === spotId);
    const config = TOWERS[this.selectedTower];
    if (!spot || this.light < config.cost) {
      this.message = "灯油不足。";
      this.emitState();
      return;
    }

    this.light -= config.cost;
    const sprite = this.add.image(spot.x, spot.y - 10, config.asset).setScale(0.36).setDepth(14);
    this.towers.push({ kind: this.selectedTower, spotId, sprite, cooldown: 180 });
    this.message = `${config.name} 已点亮。`;
    this.drawRanges();
    this.emitState();
  }

  private startWave(): void {
    if (this.waveRunning || this.ended || this.wave >= FIRST_LEVEL.waves.length) {
      return;
    }

    const config = FIRST_LEVEL.waves[this.wave];
    const tasks: SpawnTask[] = [];
    let base = 0;
    for (const entry of config.entries) {
      const offset = entry.delayMs ?? 0;
      for (let index = 0; index < entry.count; index += 1) {
        tasks.push({ at: base + offset + index * entry.intervalMs, enemy: entry.enemy });
      }
      base += offset + entry.count * entry.intervalMs;
    }
    this.spawnTasks = tasks.sort((a, b) => a.at - b.at);
    this.spawnClock = 0;
    this.waveRunning = true;
    this.message = config.title;
    this.emitState();
  }

  private updateSpawns(deltaMs: number): void {
    if (!this.waveRunning) {
      return;
    }
    this.spawnClock += deltaMs;
    while (this.spawnTasks[0] && this.spawnTasks[0].at <= this.spawnClock) {
      const task = this.spawnTasks.shift();
      if (task) {
        this.spawnEnemy(task.enemy);
      }
    }
  }

  private spawnEnemy(kind: EnemyKind): void {
    const config = ENEMIES[kind];
    const start = FIRST_LEVEL.path[0];
    const sprite = this.add.image(start.x, start.y, config.asset).setScale(kind === "brute" ? 0.35 : 0.28).setDepth(18);
    this.enemies.push({
      id: this.nextEnemyId,
      kind,
      sprite,
      hp: config.health,
      pathIndex: 0,
      progress: 0,
      slowUntil: 0,
      slowFactor: 1
    });
    this.nextEnemyId += 1;
  }

  private updateEnemies(dt: number): void {
    for (const enemy of [...this.enemies]) {
      const config = ENEMIES[enemy.kind];
      const from = FIRST_LEVEL.path[enemy.pathIndex];
      const to = FIRST_LEVEL.path[enemy.pathIndex + 1];
      if (!to) {
        this.leakEnemy(enemy);
        continue;
      }

      const factor = enemy.slowUntil > this.time.now ? enemy.slowFactor : 1;
      const distance = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
      enemy.progress += (config.speed * factor * dt) / distance;
      if (enemy.progress >= 1) {
        enemy.pathIndex += 1;
        enemy.progress = 0;
      }

      const currentFrom = FIRST_LEVEL.path[enemy.pathIndex] ?? from;
      const currentTo = FIRST_LEVEL.path[enemy.pathIndex + 1] ?? to;
      const x = Phaser.Math.Linear(currentFrom.x, currentTo.x, enemy.progress);
      const y = Phaser.Math.Linear(currentFrom.y, currentTo.y, enemy.progress);
      enemy.sprite.setPosition(x, y);
      enemy.sprite.setDepth(18 + y / 1000);
    }
  }

  private updateTowers(deltaMs: number): void {
    for (const tower of this.towers) {
      tower.cooldown -= deltaMs;
      if (tower.cooldown > 0) {
        continue;
      }

      const config = TOWERS[tower.kind];
      const origin = tower.sprite.getCenter();
      const target = this.enemies.find((enemy) => {
        return Phaser.Math.Distance.Between(origin.x, origin.y, enemy.sprite.x, enemy.sprite.y) <= config.range;
      });
      if (!target) {
        continue;
      }

      tower.cooldown = config.cooldownMs;
      this.fireTower(tower, target);
    }
  }

  private fireTower(tower: TowerActor, target: EnemyActor): void {
    const config = TOWERS[tower.kind];
    const effectKey = tower.kind === "flare" ? ASSET_KEYS.vfx.flare : tower.kind === "foghorn" ? ASSET_KEYS.vfx.shock : ASSET_KEYS.vfx.hit;
    const effect = this.add.image(target.sprite.x, target.sprite.y, effectKey).setScale(tower.kind === "flare" ? 0.24 : 0.18).setDepth(30).setAlpha(0.92);
    this.tweens.add({ targets: effect, alpha: 0, scale: effect.scale + 0.12, duration: 260, onComplete: () => effect.destroy() });

    if (config.splash > 0) {
      for (const enemy of this.enemies) {
        const distance = Phaser.Math.Distance.Between(target.sprite.x, target.sprite.y, enemy.sprite.x, enemy.sprite.y);
        if (distance <= config.splash) {
          this.damageEnemy(enemy, config.damage);
          if (config.slow > 0) {
            enemy.slowFactor = 1 - config.slow;
            enemy.slowUntil = this.time.now + 1100;
          }
        }
      }
      return;
    }

    this.damageEnemy(target, config.damage);
  }

  private damageEnemy(enemy: EnemyActor, damage: number): void {
    enemy.hp -= damage;
    enemy.sprite.setTintFill(0xffe0a6);
    this.time.delayedCall(45, () => enemy.sprite.clearTint());
    if (enemy.hp > 0) {
      return;
    }

    this.light += ENEMIES[enemy.kind].reward;
    const burst = this.add.image(enemy.sprite.x, enemy.sprite.y, ASSET_KEYS.vfx.splash).setScale(0.16).setDepth(28);
    this.tweens.add({ targets: burst, alpha: 0, scale: 0.26, duration: 220, onComplete: () => burst.destroy() });
    enemy.sprite.destroy();
    this.enemies = this.enemies.filter((item) => item.id !== enemy.id);
    this.emitState();
  }

  private leakEnemy(enemy: EnemyActor): void {
    this.life -= ENEMIES[enemy.kind].damage;
    enemy.sprite.destroy();
    this.enemies = this.enemies.filter((item) => item.id !== enemy.id);
    this.message = this.life > 0 ? "灯光被黑潮削弱。" : "灯塔熄灭。";
    this.emitState();
    if (this.life <= 0) {
      this.finish("lost");
    }
  }

  private checkWaveComplete(): void {
    if (!this.waveRunning || this.spawnTasks.length > 0 || this.enemies.length > 0) {
      return;
    }

    this.waveRunning = false;
    this.wave += 1;
    if (this.wave >= FIRST_LEVEL.waves.length) {
      this.finish("won");
      return;
    }

    this.light += 46 + this.wave * 12;
    this.message = "灯还亮着。";
    this.emitState();
  }

  private finish(status: "won" | "lost"): void {
    this.ended = true;
    const stars = status === "won" ? (this.life >= 14 ? 3 : this.life >= 8 ? 2 : 1) : 0;
    const result = { status, stars, bestWave: this.wave };
    this.message = status === "won" ? "最后一束光守住了。" : "海雾吞没了灯塔。";
    this.callbacks?.onResult(result);
    this.emitState(result);
  }

  private emitState(result?: GameUiState["result"]): void {
    this.callbacks?.onState({
      life: Math.max(0, this.life),
      light: this.light,
      wave: Math.min(this.wave + 1, FIRST_LEVEL.waves.length),
      waveCount: FIRST_LEVEL.waves.length,
      selectedTower: this.selectedTower,
      paused: this.scene.isPaused(),
      speed: this.speed,
      message: this.message,
      result
    });
  }
}

