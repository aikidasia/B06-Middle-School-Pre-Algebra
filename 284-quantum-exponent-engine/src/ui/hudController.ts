import EventEmitter from 'eventemitter3';
import { CUSTOM_GEAR_PARTS } from '../data/parts';
import type { GameStateSnapshot } from '../types';

export interface BannerSpec {
  kind: 'clue' | 'hint' | 'overload' | 'surge';
  title: string;
  body: string;
  math?: string;
  ttlMs?: number;
}

export class HudController {
  private readonly bus: EventEmitter;
  private readonly hudLayer = document.getElementById('hud-layer')!;
  private readonly titleOverlay = document.getElementById('title-overlay')!;
  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly hudScore = document.getElementById('hud-score')!;
  private readonly hudSolved = document.getElementById('hud-solved')!;
  private readonly hudSurgeBadge = document.getElementById('hud-surge-badge')!;
  private readonly surgePips = [
    document.getElementById('surge-pip-0')!,
    document.getElementById('surge-pip-1')!,
    document.getElementById('surge-pip-2')!,
  ];
  private readonly hudTier = document.getElementById('hud-tier')!;
  private readonly hudExpr = document.getElementById('hud-expr')!;
  private readonly hudTarget = document.getElementById('hud-target')!;
  private readonly hudRhythmBar = document.getElementById('hud-rhythm-bar')!;
  private readonly hudBanners = document.getElementById('hud-banners')!;
  private readonly hudSparks = document.getElementById('hud-sparks')!;
  private readonly hudPartsBadge = document.getElementById('hud-parts-badge')!;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  private readonly btnClue = document.getElementById('btn-clue') as HTMLButtonElement;
  private readonly btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private readonly btnSpark = document.getElementById('btn-spark') as HTMLButtonElement;
  private readonly btnBay = document.getElementById('btn-bay') as HTMLButtonElement;
  private readonly controlHint = document.getElementById('control-hint')!;

  private readonly bayModal = document.getElementById('bay-modal')!;
  private readonly bayGrid = document.getElementById('bay-grid')!;
  private readonly btnBayClose = document.getElementById('btn-bay-close') as HTMLButtonElement;

  private readonly helpModal = document.getElementById('help-modal')!;
  private readonly btnHelpClose = document.getElementById('btn-help-close') as HTMLButtonElement;

  private latestState: GameStateSnapshot | null = null;
  private bannerTimer: number | null = null;

  constructor(bus: EventEmitter) {
    this.bus = bus;
    this.updateDeviceHint();
    this.bindEvents();
  }

  private updateDeviceHint(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.controlHint.textContent = coarse
      ? 'Tap a gear or drag the glowing ring onto it'
      : 'Click a gear or drag the glowing ring · Keys 1–5';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      if (this.btnStart.disabled) return;
      this.bus.emit('ui:start');
    });

    this.btnMute.addEventListener('click', () => this.bus.emit('ui:mute'));
    this.btnHelp.addEventListener('click', () => {
      this.bus.emit('ui:click');
      this.helpModal.classList.remove('hidden');
    });
    this.btnHelpClose.addEventListener('click', () => {
      this.bus.emit('ui:click');
      this.helpModal.classList.add('hidden');
    });

    this.btnClue.addEventListener('click', () => this.bus.emit('ui:clue'));
    this.btnHint.addEventListener('click', () => this.bus.emit('ui:hint'));
    this.btnSpark.addEventListener('click', () => this.bus.emit('ui:spark'));
    this.btnBay.addEventListener('click', () => {
      this.bus.emit('ui:click');
      this.renderBayModal();
      this.bayModal.classList.remove('hidden');
    });
    this.btnBayClose.addEventListener('click', () => {
      this.bus.emit('ui:click');
      this.bayModal.classList.add('hidden');
    });

    // Global keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (!this.latestState) return;
      if (this.latestState.screen === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !this.btnStart.disabled) {
          e.preventDefault();
          this.bus.emit('ui:start');
        }
        return;
      }
      if (e.key === 'Escape') {
        this.bayModal.classList.add('hidden');
        this.helpModal.classList.add('hidden');
        return;
      }
      if (!this.bayModal.classList.contains('hidden') || !this.helpModal.classList.contains('hidden')) {
        return;
      }
      if (e.key >= '1' && e.key <= '5') {
        const rules = ['merger', 'splitter', 'power', 'inverter', 'zero'] as const;
        this.bus.emit('ui:rule', rules[Number(e.key) - 1]);
      } else if (e.key.toLowerCase() === 'q') {
        this.bus.emit('ui:clue');
      } else if (e.key.toLowerCase() === 'w') {
        this.bus.emit('ui:hint');
      } else if (e.key.toLowerCase() === 'e') {
        this.bus.emit('ui:spark');
      } else if (e.key.toLowerCase() === 'b') {
        this.bus.emit('ui:click');
        this.renderBayModal();
        this.bayModal.classList.remove('hidden');
      } else if (e.key.toLowerCase() === 'm') {
        this.bus.emit('ui:mute');
      }
    });
  }

  public setReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'ENGAGE ENGINE';
  }

  public syncState(state: GameStateSnapshot): void {
    this.latestState = state;
    if (state.screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.hudLayer.classList.add('hud-hidden');
    } else {
      this.titleOverlay.classList.add('hidden');
      this.hudLayer.classList.remove('hud-hidden');
    }

    this.hudScore.textContent = String(state.score);
    this.hudSolved.textContent = String(state.solved);
    this.hudTier.textContent = state.surgeActive
      ? `TIER ${state.tier} · SURGE ${state.surgeMultiplier}×`
      : `TIER ${state.tier} CIRCUIT`;
    this.hudExpr.textContent = state.currentExpr;
    this.hudTarget.textContent = state.targetExpr;

    const ratio = state.rhythmDuration > 0 ? Math.max(0, Math.min(1, state.rhythmRemaining / state.rhythmDuration)) : 0;
    this.hudRhythmBar.style.width = `${(ratio * 100).toFixed(1)}%`;

    if (state.surgeActive) {
      this.hudSurgeBadge.textContent = `SURGE ${state.surgeMultiplier}×`;
      this.hudSurgeBadge.classList.add('active');
    } else {
      this.hudSurgeBadge.textContent = `${state.surgeCharge}/3`;
      this.hudSurgeBadge.classList.remove('active');
    }

    this.surgePips.forEach((pip, idx) => {
      if (state.surgeActive || idx < state.surgeCharge) {
        pip.classList.add('filled');
      } else {
        pip.classList.remove('filled');
      }
    });

    this.hudSparks.textContent = String(state.sparks);
    this.btnSpark.disabled = state.sparks <= 0;

    this.hudPartsBadge.textContent = `${state.installedParts.length}/3`;
    const hasUninstalledUnlock =
      state.unlockedParts.length > state.installedParts.length && state.installedParts.length < 3;
    this.btnBay.classList.toggle('has-unlock', hasUninstalledUnlock);

    this.btnMute.textContent = state.muted ? 'AUDIO: OFF' : 'AUDIO: ON';

    if (!this.bayModal.classList.contains('hidden')) {
      this.renderBayModal();
    }
  }

  public showBanner(spec: BannerSpec): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
    this.hudBanners.innerHTML = '';
    const card = document.createElement('div');
    card.className = `banner-card ${spec.kind}`;
    const textWrap = document.createElement('div');
    const titleEl = document.createElement('strong');
    titleEl.textContent = `${spec.title} `;
    textWrap.appendChild(titleEl);
    const bodyEl = document.createElement('span');
    bodyEl.textContent = spec.body;
    textWrap.appendChild(bodyEl);
    if (spec.math) {
      const br = document.createElement('br');
      const mathEl = document.createElement('span');
      mathEl.className = 'banner-math';
      mathEl.textContent = spec.math;
      textWrap.appendChild(br);
      textWrap.appendChild(mathEl);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'banner-close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => {
      this.clearBanner();
    });

    card.appendChild(textWrap);
    card.appendChild(closeBtn);
    this.hudBanners.appendChild(card);

    if (spec.ttlMs && spec.ttlMs > 0) {
      this.bannerTimer = window.setTimeout(() => {
        this.clearBanner();
      }, spec.ttlMs);
    }
  }

  public clearBanner(): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
    this.hudBanners.innerHTML = '';
  }

  private renderBayModal(): void {
    const state = this.latestState;
    if (!state) return;
    this.bayGrid.innerHTML = '';

    for (const part of CUSTOM_GEAR_PARTS) {
      const unlocked = state.unlockedParts.includes(part.id);
      const installed = state.installedParts.includes(part.id);
      const card = document.createElement('div');
      card.className = `part-card${unlocked ? ' unlocked' : ''}${installed ? ' installed' : ''}`;

      const head = document.createElement('div');
      const h4 = document.createElement('h4');
      h4.textContent = `${part.name} · ${part.bonusTag}`;
      const p = document.createElement('p');
      p.textContent = part.effect;
      head.appendChild(h4);
      head.appendChild(p);

      const btn = document.createElement('button');
      btn.className = `part-action${installed ? ' installed' : unlocked ? ' install' : ''}`;
      if (!unlocked) {
        btn.textContent = 'Locked (Trigger Energy Surge)';
        btn.disabled = true;
      } else if (installed) {
        btn.textContent = 'Installed · Click to Remove';
        btn.addEventListener('click', () => this.bus.emit('ui:togglePart', part.id));
      } else if (state.installedParts.length >= 3) {
        btn.textContent = 'Sockets Full (Remove 1 First)';
        btn.disabled = true;
      } else {
        btn.textContent = 'Install into Engine Socket';
        btn.addEventListener('click', () => this.bus.emit('ui:togglePart', part.id));
      }

      card.appendChild(head);
      card.appendChild(btn);
      this.bayGrid.appendChild(card);
    }
  }
}
