import { loadState, saveState } from '@pillowfort/web-kit/platform';

export interface RadarRecords {
  highScore: number;
  bestStreak: number;
}

const DEFAULT_RECORDS: RadarRecords = {
  highScore: 0,
  bestStreak: 0,
};

export async function loadRecords(): Promise<RadarRecords> {
  const raw = await loadState<Partial<RadarRecords>>('radar_rescue_records', DEFAULT_RECORDS);
  return {
    highScore: Number.isFinite(raw?.highScore) ? Math.max(0, raw.highScore!) : 0,
    bestStreak: Number.isFinite(raw?.bestStreak) ? Math.max(0, raw.bestStreak!) : 0,
  };
}

export async function saveRecords(records: RadarRecords): Promise<void> {
  await saveState('radar_rescue_records', {
    highScore: Math.max(0, Math.floor(records.highScore)),
    bestStreak: Math.max(0, Math.floor(records.bestStreak)),
  });
}
