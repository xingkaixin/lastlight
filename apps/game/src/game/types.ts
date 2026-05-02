import type { TowerKind } from "@lastlight/content";

export type GameUiState = {
  life: number;
  light: number;
  wave: number;
  waveCount: number;
  selectedTower: TowerKind;
  paused: boolean;
  speed: 1 | 2 | 4;
  message: string;
  result?: {
    status: "won" | "lost";
    stars: number;
    bestWave: number;
  };
};

export type GameCallbacks = {
  onState: (state: GameUiState) => void;
  onResult: (result: NonNullable<GameUiState["result"]>) => void;
};
