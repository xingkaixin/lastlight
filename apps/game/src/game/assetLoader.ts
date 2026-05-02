import Phaser from "phaser";

type ManifestEntry = {
  name: string;
  path: string;
};

type Manifest = {
  assets: Record<string, ManifestEntry[]>;
};

export class AssetLoaderScene extends Phaser.Scene {
  constructor() {
    super("asset-loader");
  }

  preload(): void {
    this.load.json("asset-manifest", "/sliced/manifest.json");
  }

  create(): void {
    const manifest = this.cache.json.get("asset-manifest") as Manifest;

    for (const [group, entries] of Object.entries(manifest.assets)) {
      for (const entry of entries) {
        const key = `${group}:${entry.name}`;
        const url = `/${entry.path.replace(/^assets\//, "")}`;
        this.load.image(key, url);
      }
    }

    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      this.scene.start("play");
    });
    this.load.start();
  }
}
