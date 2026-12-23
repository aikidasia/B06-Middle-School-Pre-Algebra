import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { SaveData } from './types';
import { LEVELS } from './levels';

const SAVE_KEY = 'alpine_tramway_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedLevels: [],
  highScore: 0,
  currentLevelIndex: 0,
};

export async function loadProgress(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, completedLevels: [] };
  }
  const completed = Array.isArray(raw.completedLevels)
    ? raw.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= LEVELS.length)
    : [];
  const idx =
    Number.isInteger(raw.currentLevelIndex) &&
    (raw.currentLevelIndex as number) >= 0 &&
    (raw.currentLevelIndex as number) < LEVELS.length
      ? (raw.currentLevelIndex as number)
      : 0;
  return {
    schemaVersion: 1,
    completedLevels: Array.from(new Set(completed)),
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
    currentLevelIndex: idx,
  };
}

export async function saveProgress(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}
