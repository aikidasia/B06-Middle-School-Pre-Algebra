import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LEVELS, medalRank } from './levels';
import type { MedalTier, SaveData } from './types';

const SAVE_KEY = 'tape_diagram_telegraph_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevelId: 1,
  medals: {},
  highScore: 0,
  totalScore: 0,
};

export async function loadProgress(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, medals: {} };
  }

  const medals: Record<number, MedalTier> = {};
  if (raw.medals && typeof raw.medals === 'object') {
    for (const lvl of LEVELS) {
      const m = (raw.medals as Record<string | number, unknown>)[lvl.id];
      if (m === 'gold' || m === 'silver' || m === 'bronze') {
        medals[lvl.id] = m;
      }
    }
  }

  const unlockedLevelId =
    Number.isFinite(raw.unlockedLevelId) && (raw.unlockedLevelId as number) >= 1
      ? Math.min(LEVELS.length, Math.floor(raw.unlockedLevelId as number))
      : 1;

  return {
    schemaVersion: 1,
    unlockedLevelId,
    medals,
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, raw.highScore as number) : 0,
    totalScore: Number.isFinite(raw.totalScore) ? Math.max(0, raw.totalScore as number) : 0,
  };
}

export async function persistProgress(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12000 });
}

export function recordLevelClear(
  save: SaveData,
  levelId: number,
  medal: MedalTier,
  pointsEarned: number
): SaveData {
  const prevMedal = save.medals[levelId] ?? 'none';
  const bestMedal = medalRank(medal) > medalRank(prevMedal) ? medal : prevMedal;
  const nextMedals = { ...save.medals, [levelId]: bestMedal };
  const nextUnlocked = Math.min(LEVELS.length, Math.max(save.unlockedLevelId, levelId + 1));
  const nextTotalScore = save.totalScore + pointsEarned;
  const nextHighScore = Math.max(save.highScore, nextTotalScore);

  return {
    ...save,
    unlockedLevelId: nextUnlocked,
    medals: nextMedals,
    totalScore: nextTotalScore,
    highScore: nextHighScore,
  };
}
