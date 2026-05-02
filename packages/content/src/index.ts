export type Point = { x: number; y: number };

export type TowerKind = "beacon" | "flare" | "foghorn" | "harpoon";

export type EnemyKind = "drowned" | "crawler" | "wraith" | "brute";

export type TowerConfig = {
  id: TowerKind;
  name: string;
  asset: string;
  icon: string;
  cost: number;
  range: number;
  damage: number;
  cooldownMs: number;
  splash: number;
  slow: number;
  description: string;
};

export type EnemyConfig = {
  id: EnemyKind;
  name: string;
  asset: string;
  health: number;
  speed: number;
  reward: number;
  damage: number;
};

export type WaveEntry = {
  enemy: EnemyKind;
  count: number;
  intervalMs: number;
  delayMs?: number;
};

export type WaveConfig = {
  title: string;
  entries: WaveEntry[];
};

export type BuildSpot = {
  id: string;
  x: number;
  y: number;
};

export type LevelConfig = {
  id: string;
  name: string;
  chapter: string;
  intro: string;
  width: number;
  height: number;
  startLight: number;
  startLife: number;
  path: Point[];
  buildSpots: BuildSpot[];
  waves: WaveConfig[];
};

export const ASSET_KEYS = {
  environment: {
    skyline: "environment:distant_ruined_skyline",
    sea: "environment:storm_sea_and_cliffs",
    walls: "environment:fortress_walls_and_causeway",
    foreground: "environment:foreground_rocks_and_debris"
  },
  towers: {
    beacon: "towers:beacon_turret",
    flare: "towers:flare_mortar",
    foghorn: "towers:foghorn_shock_tower",
    harpoon: "towers:harpoon_ballista",
    lighthouse: "towers:lighthouse_core"
  },
  enemies: {
    drowned: "enemies:drowned_scout",
    crawler: "enemies:barnacle_crawler",
    wraith: "enemies:fog_wraith",
    brute: "enemies:armored_crab_brute"
  },
  vfx: {
    beam: "vfx:lighthouse_beam_cone",
    flare: "vfx:flare_explosion",
    shock: "vfx:shock_impact_ring",
    hit: "vfx:focused_lens_ray",
    splash: "vfx:wave_splash_impact"
  },
  icons: {
    light: "ui_icons:light_resource",
    health: "ui_icons:health",
    wave: "ui_icons:wave_incoming",
    pause: "ui_icons:pause",
    play: "ui_icons:play",
    speed: "ui_icons:speed_up"
  }
} as const;

export const TOWERS: Record<TowerKind, TowerConfig> = {
  beacon: {
    id: "beacon",
    name: "信标塔",
    asset: ASSET_KEYS.towers.beacon,
    icon: "ui_icons:build_tower",
    cost: 70,
    range: 170,
    damage: 24,
    cooldownMs: 720,
    splash: 0,
    slow: 0,
    description: "稳定单体光束，适合处理前排。"
  },
  flare: {
    id: "flare",
    name: "照明弹",
    asset: ASSET_KEYS.towers.flare,
    icon: "ui_icons:burn_effect",
    cost: 95,
    range: 150,
    damage: 34,
    cooldownMs: 1150,
    splash: 58,
    slow: 0,
    description: "范围爆燃，适合密集潮群。"
  },
  foghorn: {
    id: "foghorn",
    name: "雾笛塔",
    asset: ASSET_KEYS.towers.foghorn,
    icon: "ui_icons:slow_effect",
    cost: 85,
    range: 145,
    damage: 12,
    cooldownMs: 900,
    splash: 44,
    slow: 0.42,
    description: "声波减速，帮火力争取时间。"
  },
  harpoon: {
    id: "harpoon",
    name: "鱼叉弩",
    asset: ASSET_KEYS.towers.harpoon,
    icon: "ui_icons:damage",
    cost: 120,
    range: 210,
    damage: 58,
    cooldownMs: 1350,
    splash: 0,
    slow: 0,
    description: "高伤远射，适合处理厚甲目标。"
  }
};

export const ENEMIES: Record<EnemyKind, EnemyConfig> = {
  drowned: {
    id: "drowned",
    name: "溺潮斥候",
    asset: ASSET_KEYS.enemies.drowned,
    health: 72,
    speed: 56,
    reward: 9,
    damage: 1
  },
  crawler: {
    id: "crawler",
    name: "藤壳爬行者",
    asset: ASSET_KEYS.enemies.crawler,
    health: 110,
    speed: 42,
    reward: 13,
    damage: 1
  },
  wraith: {
    id: "wraith",
    name: "雾影",
    asset: ASSET_KEYS.enemies.wraith,
    health: 68,
    speed: 78,
    reward: 11,
    damage: 1
  },
  brute: {
    id: "brute",
    name: "甲壳重潮",
    asset: ASSET_KEYS.enemies.brute,
    health: 260,
    speed: 32,
    reward: 32,
    damage: 2
  }
};

export const LEVELS: LevelConfig[] = [
  {
    id: "first_watch",
    name: "潮雾初至",
    chapter: "最后一座灯塔",
    intro: "黑潮从旧码头退潮线里站起。灯塔还亮着。",
    width: 1280,
    height: 720,
    startLight: 210,
    startLife: 18,
    path: [
      { x: -40, y: 515 },
      { x: 180, y: 514 },
      { x: 330, y: 450 },
      { x: 500, y: 465 },
      { x: 645, y: 385 },
      { x: 815, y: 395 },
      { x: 965, y: 320 },
      { x: 1180, y: 330 },
      { x: 1318, y: 292 }
    ],
    buildSpots: [
      { id: "b01", x: 230, y: 390 },
      { id: "b02", x: 385, y: 560 },
      { id: "b03", x: 560, y: 310 },
      { id: "b04", x: 735, y: 505 },
      { id: "b05", x: 900, y: 235 },
      { id: "b06", x: 1045, y: 420 }
    ],
    waves: [
      {
        title: "第一阵潮声很轻。",
        entries: [{ enemy: "drowned", count: 10, intervalMs: 900 }]
      },
      {
        title: "壳在石路上刮响。",
        entries: [
          { enemy: "drowned", count: 8, intervalMs: 780 },
          { enemy: "crawler", count: 5, intervalMs: 1150, delayMs: 1500 }
        ]
      },
      {
        title: "雾先于尸潮抵达。",
        entries: [
          { enemy: "wraith", count: 9, intervalMs: 720 },
          { enemy: "crawler", count: 6, intervalMs: 1050, delayMs: 2500 }
        ]
      },
      {
        title: "重潮撞向最后的光。",
        entries: [
          { enemy: "drowned", count: 10, intervalMs: 620 },
          { enemy: "wraith", count: 6, intervalMs: 760, delayMs: 1600 },
          { enemy: "brute", count: 3, intervalMs: 1800, delayMs: 4200 }
        ]
      }
    ]
  }
];

export const FIRST_LEVEL = LEVELS[0];
