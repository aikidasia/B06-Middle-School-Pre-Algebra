import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { VaultSaveData } from '../types';

const SAVE_KEY = 'flip_sign_vault_records';

const DEFAULT_SAVE: VaultSaveData = {
  schemaVersion: 1,
  highScore: 0,
  totalVaultsCracked: 0,
  totalEchoesCracked: 0,
};

export async function loadVaultRecords(): Promise<VaultSaveData> {
  const raw = await loadState<Partial<VaultSaveData>>(SAVE_KEY, DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE };
  }
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
    totalVaultsCracked: Number.isFinite(raw.totalVaultsCracked)
      ? Number(raw.totalVaultsCracked)
      : 0,
    totalEchoesCracked: Number.isFinite(raw.totalEchoesCracked)
      ? Number(raw.totalEchoesCracked)
      : 0,
  };
}

export async function saveVaultRecords(data: VaultSaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindVaultAutoSave(getData: () => VaultSaveData): () => void {
  return registerAutoSave(() => getData(), {
    intervalMs: 12000,
    key: SAVE_KEY,
  });
}
