import EventEmitter from 'eventemitter3';

export interface GameEvents {
  'desk:stamp-success': (payload: { amountText: string; totalBalancedCount: number }) => void;
  'desk:stamp-error': () => void;
  'desk:promotion': () => void;
  'desk:new-shift': (payload: { quotaDone: number }) => void;
  'desk:dial-tick': () => void;
}

export const gameEvents = new EventEmitter<GameEvents>();
