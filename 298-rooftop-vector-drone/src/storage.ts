import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData } from './types';

const SAVE_KEY = 'rooftop_vector_drone_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  highestMissionIndex: 0,
  exactVectorsTotal: 0,
  upgrades: {
    batteryTier: 0,
    rotorTier: 0,
    radarTier: 0,
  },
};

export async function loadProgress(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const u = raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : DEFAULT_SAVE.upgrades;
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
    bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, Number(raw.bestStreak)) : 0,
    highestMissionIndex: Number.isFinite(raw.highestMissionIndex)
      ? Math.max(0, Math.floor(Number(raw.highestMissionIndex)))
      : 0,
    exactVectorsTotal: Number.isFinite(raw.exactVectorsTotal)
      ? Math.max(0, Math.floor(Number(raw.exactVectorsTotal)))
      : 0,
    upgrades: {
      batteryTier: Number.isFinite(u.batteryTier) ? Math.min(3, Math.max(0, Math.floor(u.batteryTier))) : 0,
      rotorTier: Number.isFinite(u.rotorTier) ? Math.min(2, Math.max(0, Math.floor(u.rotorTier))) : 0,
      radarTier: Number.isFinite(u.radarTier) ? Math.min(2, Math.max(0, Math.floor(u.radarTier))) : 0,
    },
  };
}

export async function saveProgress(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, data);
  } catch {
    // Non-fatal in sandboxed contexts
  }
}

export function bindAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => getSnapshot(), { intervalMs: 12000, key: SAVE_KEY });
}
