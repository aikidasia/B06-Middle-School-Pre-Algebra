import EventEmitter from 'eventemitter3';

export interface GameEvents {
  'vfx:click': () => void;
  'vfx:gearSpin': (dir: number) => void;
  'vfx:error': (message?: string) => void;
  'vfx:annihilate': (variable: 'x' | 'y') => void;
  'vfx:tumblerLock': () => void;
  'vfx:vaultUnlock': () => void;
  'vfx:surgeWarning': (row: 'A' | 'B') => void;
  'vfx:surgeStrike': (row: 'A' | 'B') => void;
  'state:changed': () => void;
}

export const gameEvents = new EventEmitter<GameEvents>();
