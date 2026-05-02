export type LevelResult = {
  stars: number;
  bestWave: number;
  clearedAt?: string;
};

export type SaveData = {
  version: 1;
  updatedAt: string;
  lastLevelId: string;
  clearedLevels: Record<string, LevelResult>;
  settings: {
    speed: 1 | 2 | 4;
  };
};

const DB_NAME = "lastlight";
const STORE_NAME = "saves";
const SAVE_KEY = "main";

export const defaultSave: SaveData = {
  version: 1,
  updatedAt: new Date(0).toISOString(),
  lastLevelId: "first_watch",
  clearedLevels: {},
  settings: {
    speed: 1
  }
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadSave(): Promise<SaveData> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).get(SAVE_KEY);
    request.onsuccess = () => resolve(request.result ?? defaultSave);
    request.onerror = () => reject(request.error);
  });
}

export async function writeSave(save: SaveData): Promise<void> {
  const db = await openDb();
  const next = {...save, updatedAt: new Date().toISOString()};
  localStorage.setItem("lastlight:lastLevelId", next.lastLevelId);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(next, SAVE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function recordLevelResult(levelId: string, stars: number, bestWave: number): Promise<SaveData> {
  const save = await loadSave();
  const current = save.clearedLevels[levelId];
  const nextStars = Math.max(current?.stars ?? 0, stars);
  const nextWave = Math.max(current?.bestWave ?? 0, bestWave);
  const next: SaveData = {
    ...save,
    lastLevelId: levelId,
    clearedLevels: {
      ...save.clearedLevels,
      [levelId]: {
        stars: nextStars,
        bestWave: nextWave,
        clearedAt: stars > 0 ? new Date().toISOString() : current?.clearedAt
      }
    }
  };
  await writeSave(next);
  return next;
}
