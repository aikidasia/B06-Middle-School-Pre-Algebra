import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { PersistentRecords } from '../types';

const RECORDS_KEY = 'refinery_records_v1';

const DEFAULT_RECORDS: PersistentRecords = {
  highScore: 0,
  bestStreak: 0,
  totalBatches: 0,
};

export async function loadRecords(): Promise<PersistentRecords> {
  const raw = await loadState<Partial<PersistentRecords>>(RECORDS_KEY, DEFAULT_RECORDS);
  return {
    highScore: Number.isFinite(raw?.highScore) ? Math.max(0, raw!.highScore!) : 0,
    bestStreak: Number.isFinite(raw?.bestStreak) ? Math.max(0, raw!.bestStreak!) : 0,
    totalBatches: Number.isFinite(raw?.totalBatches) ? Math.max(0, raw!.totalBatches!) : 0,
  };
}

export async function saveRecords(records: PersistentRecords): Promise<void> {
  await saveState(RECORDS_KEY, records);
}
