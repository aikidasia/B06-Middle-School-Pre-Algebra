import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

const SAVE_KEY = 'sailmakers_shears_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  totalProfit: 0,
  highestUnlocked: 6, // Allow jumping to any order while tracking completion badges
  records: {},
};

export async function loadLoftSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const records: SaveData['records'] = {};
  if (raw.records && typeof raw.records === 'object') {
    for (const [k, v] of Object.entries(raw.records)) {
      const id = Number(k);
      if (Number.isFinite(id) && v && typeof v === 'object') {
        records[id] = {
          completed: Boolean(v.completed),
          bestProfit: Number.isFinite(v.bestProfit) ? v.bestProfit : 0,
          bestAccuracy: Number.isFinite(v.bestAccuracy) ? v.bestAccuracy : 0,
        };
      }
    }
  }
  const totalProfit =
    typeof raw.totalProfit === 'number' && Number.isFinite(raw.totalProfit)
      ? raw.totalProfit
      : 0;
  const highestUnlocked =
    typeof raw.highestUnlocked === 'number' && Number.isFinite(raw.highestUnlocked)
      ? Math.max(1, Math.min(6, raw.highestUnlocked))
      : 6;
  return {
    schemaVersion: 1,
    totalProfit,
    highestUnlocked,
    records,
  };
}

export async function persistLoftSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindLoftAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), {
    intervalMs: 12000,
    key: SAVE_KEY,
  });
}
