import Phaser from "phaser";
import { AssetLoaderScene } from "./assetLoader";
import { PlayScene } from "./PlayScene";
import type { GameCallbacks } from "./types";

export function createGame(parent: HTMLElement, callbacks: GameCallbacks): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 1280,
    height: 720,
    backgroundColor: "#081013",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: {
      antialias: true,
      pixelArt: false
    },
    scene: [new AssetLoaderScene(), new PlayScene(callbacks)]
  });
}
