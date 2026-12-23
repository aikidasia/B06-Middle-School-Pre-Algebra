import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

const STORAGE_KEY = 'percent_grid_vault_records';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  conduitsCleared: 0,
};

export async function loadRecords(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(STORAGE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE };
  }
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
    bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, Number(raw.bestStreak)) : 0,
    conduitsCleared: Number.isFinite(raw.conduitsCleared)
      ? Math.max(0, Number(raw.conduitsCleared))
      : 0,
  };
}

export async function saveRecords(data: SaveData): Promise<void> {
  await saveState(STORAGE_KEY, data);
}

export function bindAutoSave(getData: () => SaveData): () => void {
  return registerAutoSave(() => ({ [STORAGE_KEY]: getData() }), { intervalMs: 12000 });
}
