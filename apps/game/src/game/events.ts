import Phaser from "phaser";
import type { TowerKind } from "@lastlight/content";

export type GameCommand =
  | { type: "selectTower"; tower: TowerKind }
  | { type: "startWave" }
  | { type: "togglePause" }
  | { type: "setSpeed"; speed: 1 | 2 | 4 }
  | { type: "restart" };

export const gameEvents = new Phaser.Events.EventEmitter();

export function sendGameCommand(command: GameCommand): void {
  gameEvents.emit(command.type, command);
}
