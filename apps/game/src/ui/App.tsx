import { useEffect, useMemo, useRef, useState } from "react";
import type Phaser from "phaser";
import { FIRST_LEVEL, TOWERS, type TowerKind } from "@lastlight/content";
import { loadSave, recordLevelResult, type SaveData } from "@lastlight/storage";
import { createGame } from "../game/createGame";
import { sendGameCommand } from "../game/events";
import type { GameUiState } from "../game/types";

const initialUi: GameUiState = {
  life: FIRST_LEVEL.startLife,
  light: FIRST_LEVEL.startLight,
  wave: 1,
  waveCount: FIRST_LEVEL.waves.length,
  selectedTower: "beacon",
  paused: false,
  speed: 1,
  message: FIRST_LEVEL.intro
};

function assetUrl(key: string): string {
  const [group, name] = key.split(":");
  return `/sliced/${group}/${name}.png`;
}

export function App() {
  const canvasHost = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const resultSavedRef = useRef(false);
  const [started, setStarted] = useState(false);
  const [save, setSave] = useState<SaveData | null>(null);
  const [ui, setUi] = useState<GameUiState>(initialUi);

  const towerList = useMemo(() => Object.values(TOWERS), []);
  const cleared = save?.clearedLevels[FIRST_LEVEL.id];

  useEffect(() => {
    void loadSave().then(setSave);
  }, []);

  useEffect(() => {
    if (!started || !canvasHost.current || gameRef.current) {
      return;
    }

    resultSavedRef.current = false;
    gameRef.current = createGame(canvasHost.current, {
      onState: setUi,
      onResult: (result) => {
        if (resultSavedRef.current) {
          return;
        }
        resultSavedRef.current = true;
        void recordLevelResult(FIRST_LEVEL.id, result.stars, result.bestWave).then(setSave);
      }
    });

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, [started]);

  function chooseTower(tower: TowerKind): void {
    sendGameCommand({ type: "selectTower", tower });
    setUi((current) => ({ ...current, selectedTower: tower }));
  }

  function restart(): void {
    resultSavedRef.current = false;
    sendGameCommand({ type: "restart" });
    setUi(initialUi);
  }

  if (!started) {
    return (
      <main className="menu">
        <img className="menu-art" src="/generated/key-art-last-lighthouse.png" alt="" />
        <section className="menu-panel">
          <h1>最后一座灯塔</h1>
          <p>{FIRST_LEVEL.intro}</p>
          <div className="menu-actions">
            <button className="primary-button" onClick={() => setStarted(true)}>
              点亮灯塔
            </button>
            <span>{cleared ? `最高 ${cleared.stars} 星` : "第一夜"}</span>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="game-shell">
      <div className="game-stage">
        <div ref={canvasHost} className="canvas-host" />
        <section className="top-hud">
          <div className="resource">
            <img src={assetUrl("ui_icons:health")} alt="" />
            <strong>{ui.life}</strong>
          </div>
          <div className="resource">
            <img src={assetUrl("ui_icons:light_resource")} alt="" />
            <strong>{ui.light}</strong>
          </div>
          <div className="wave">
            {ui.wave}/{ui.waveCount}
          </div>
          <p>{ui.message}</p>
          <div className="hud-actions">
            <button onClick={() => sendGameCommand({ type: "startWave" })}>来潮</button>
            <button onClick={() => sendGameCommand({ type: "togglePause" })}>{ui.paused ? "继续" : "暂停"}</button>
            {[1, 2, 4].map((speed) => (
              <button
                key={speed}
                className={ui.speed === speed ? "active" : ""}
                onClick={() => sendGameCommand({ type: "setSpeed", speed: speed as 1 | 2 | 4 })}
              >
                {speed}x
              </button>
            ))}
          </div>
        </section>

        <section className="tower-bar">
          {towerList.map((tower) => (
            <button
              key={tower.id}
              className={ui.selectedTower === tower.id ? "tower-card selected" : "tower-card"}
              onClick={() => chooseTower(tower.id)}
            >
              <img src={assetUrl(tower.asset)} alt="" />
              <span>{tower.name}</span>
              <b>{tower.cost}</b>
            </button>
          ))}
        </section>

        {ui.result ? (
          <section className="result-panel">
            <h2>{ui.result.status === "won" ? "灯仍在海上亮着" : "灯塔熄灭"}</h2>
            <p>星级 {ui.result.stars} / 3</p>
            <button className="primary-button" onClick={restart}>
              再守一夜
            </button>
          </section>
        ) : null}
      </div>
    </main>
  );
}
