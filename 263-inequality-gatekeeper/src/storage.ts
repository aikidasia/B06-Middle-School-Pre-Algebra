import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { SaveProgress } from './types';

const STORAGE_KEY = 'inequality_gatekeeper_progress';

export const DEFAULT_PROGRESS: SaveProgress = {
  schemaVersion: 1,
  highScore: 0,
  bestWave: 1,
  unlockedBlueprints: 0,
};

export async function loadProgress(): Promise<SaveProgress> {
  try {
    const raw = await loadState<Partial<SaveProgress>>(STORAGE_KEY, DEFAULT_PROGRESS);
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_PROGRESS };
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      bestWave: Number.isFinite(raw.bestWave) ? Math.max(1, Number(raw.bestWave)) : 1,
      unlockedBlueprints: Number.isFinite(raw.unlockedBlueprints)
        ? Math.max(0, Math.min(4, Number(raw.unlockedBlueprints)))
        : 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export async function saveProgress(next: SaveProgress): Promise<void> {
  try {
    await saveState(STORAGE_KEY, next);
  } catch {
    // Non-fatal in restricted previews
  }
}
