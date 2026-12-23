import { ATTRACTIONS, partsToSymbol } from './levels';
import type { CircleType, GameStateSnapshot, RayDir, WaveRule } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onSetBoundary: (val: number) => void;
  onToggleCircle: () => void;
  onToggleRay: () => void;
  onLockGate: () => void;
  onToggleMute: () => boolean;
}

export class ParkHud {
  private hudLayer = document.getElementById('hud-layer')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private gameoverOverlay = document.getElementById('gameover-overlay')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnCircle = document.getElementById('btn-circle') as HTMLButtonElement;
  private btnCircleIcon = document.getElementById('btn-circle-icon')!;
  private btnCircleLabel = document.getElementById('btn-circle-label')!;
  private btnRay = document.getElementById('btn-ray') as HTMLButtonElement;
  private btnRayLabel = document.getElementById('btn-ray-label')!;
  private btnLock = document.getElementById('btn-lock') as HTMLButtonElement;

  private hudWave = document.getElementById('hud-wave')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudLives = document.getElementById('hud-lives')!;
  private hudBlueprints = document.getElementById('hud-blueprints')!;

  private ruleRideSprite = document.getElementById('rule-ride-sprite')!;
  private ruleRideName = document.getElementById('rule-ride-name')!;
  private rulePrompt = document.getElementById('rule-prompt')!;
  private exprBadge = document.getElementById('expr-badge')!;
  private consoleDeck = document.getElementById('console-deck')!;

  private bannerTutorial = document.getElementById('banner-tutorial')!;
  private bannerVip = document.getElementById('banner-vip')!;
  private bannerFeedback = document.getElementById('banner-feedback')!;
  private bannerUnlock = document.getElementById('banner-unlock')!;

  private overKicker = document.getElementById('over-kicker')!;
  private overTitle = document.getElementById('over-title')!;
  private overDesc = document.getElementById('over-desc')!;
  private overScore = document.getElementById('over-score')!;
  private overBest = document.getElementById('over-best')!;
  private overBlueprints = document.getElementById('over-blueprints')!;

  private nlWrap = document.getElementById('numberline-wrap')!;
  private nlSvg = document.getElementById('numberline-svg') as unknown as SVGSVGElement;

  private dragging = false;
  private currentRule: WaveRule | null = null;
  private feedbackTimer: number | null = null;
  private unlockTimer: number | null = null;

  constructor(private cb: HudCallbacks) {
    this.btnStart.addEventListener('click', () => this.cb.onStart());
    this.btnRestart.addEventListener('click', () => this.cb.onRestart());
    this.btnCircle.addEventListener('click', () => this.cb.onToggleCircle());
    this.btnRay.addEventListener('click', () => this.cb.onToggleRay());
    this.btnLock.addEventListener('click', () => this.cb.onLockGate());
    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMuteIcon(muted);
    });

    // Pointer scrubbing on the interactive number line
    const handlePointer = (clientX: number) => {
      if (!this.currentRule) return;
      const rect = this.nlWrap.getBoundingClientRect();
      if (rect.width <= 0) return;
      const padFrac = 44 / 880;
      const usableLeft = rect.left + rect.width * padFrac;
      const usableWidth = rect.width * (1 - 2 * padFrac);
      const t = Math.max(0, Math.min(1, (clientX - usableLeft) / usableWidth));
      const { minTick, maxTick, tickStep } = this.currentRule;
      const raw = minTick + t * (maxTick - minTick);
      const snapped = Math.round(raw / tickStep) * tickStep;
      const clamped = Math.max(minTick, Math.min(maxTick, snapped));
      this.cb.onSetBoundary(clamped);
    };

    this.nlWrap.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.nlWrap.setPointerCapture(e.pointerId);
      handlePointer(e.clientX);
    });
    this.nlWrap.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      handlePointer(e.clientX);
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.nlWrap.addEventListener('pointerup', endDrag);
    this.nlWrap.addEventListener('pointercancel', endDrag);
  }

  setReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'START SHIFT!';
  }

  setMuteIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.gameoverOverlay.classList.add('hidden');
    this.hudLayer.classList.add('hidden');
  }

  showPlaying(): void {
    this.titleOverlay.classList.add('hidden');
    this.gameoverOverlay.classList.add('hidden');
    this.hudLayer.classList.remove('hidden');
  }

  showGameOver(score: number, highScore: number, blueprints: number, wave: number): void {
    this.titleOverlay.classList.add('hidden');
    this.hudLayer.classList.add('hidden');
    this.gameoverOverlay.classList.remove('hidden');

    const wonAll = blueprints >= ATTRACTIONS.length;
    this.overKicker.textContent = wonAll ? 'Master Park Inspector!' : `Reached Wave ${wave}`;
    this.overTitle.textContent = wonAll ? 'ALL BLUEPRINTS UNLOCKED!' : 'SAFETY SHIFT COMPLETE!';
    this.overDesc.textContent = wonAll
      ? 'Incredible inequality mastery! Every wild attraction is open and safe for riders!'
      : 'Nice work calibrating the laser turnstiles. Ready for another shift?';
    this.overScore.textContent = String(score);
    this.overBest.textContent = String(Math.max(score, highScore));
    this.overBlueprints.textContent = `${blueprints}/${ATTRACTIONS.length}`;
  }

  showFeedback(message: string, kind: 'error' | 'success', durationMs = 2600): void {
    if (this.feedbackTimer !== null) window.clearTimeout(this.feedbackTimer);
    this.bannerFeedback.textContent = message;
    this.bannerFeedback.className = `banner-pill visible ${kind === 'error' ? 'banner-error' : 'banner-success'}`;
    if (kind === 'error') {
      this.consoleDeck.classList.add('error-flash');
      window.setTimeout(() => this.consoleDeck.classList.remove('error-flash'), 450);
    }
    this.feedbackTimer = window.setTimeout(() => {
      this.bannerFeedback.className = 'banner-pill';
      this.feedbackTimer = null;
    }, durationMs);
  }

  clearFeedback(): void {
    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
    this.bannerFeedback.className = 'banner-pill';
  }

  showUnlockBanner(rideName: string, tagline: string): void {
    if (this.unlockTimer !== null) window.clearTimeout(this.unlockTimer);
    this.bannerUnlock.textContent = `★ NEW ATTRACTION: ${rideName} — ${tagline}`;
    this.bannerUnlock.className = 'banner-pill visible banner-unlock';
    this.unlockTimer = window.setTimeout(() => {
      this.bannerUnlock.className = 'banner-pill';
      this.unlockTimer = null;
    }, 3400);
  }

  setVipBanner(visible: boolean): void {
    this.bannerVip.classList.toggle('visible', visible);
  }

  syncState(state: GameStateSnapshot, rule: WaveRule): void {
    this.currentRule = rule;

    this.hudWave.textContent = String(state.wave);
    this.hudScore.textContent = String(state.score);
    this.hudLives.textContent = '❤️'.repeat(Math.max(0, state.lives)) + '🖤'.repeat(Math.max(0, 3 - state.lives));
    this.hudBlueprints.textContent = `${state.blueprints}/${ATTRACTIONS.length}`;

    const ride = ATTRACTIONS[rule.rideIndex % ATTRACTIONS.length];
    const isCompact = window.innerHeight <= 460;
    const iconW = isCompact ? 56 : 76;
    this.ruleRideSprite.style.transform = `translateX(-${ride.iconFrame * iconW}px)`;
    this.ruleRideName.textContent = `${ride.name.toUpperCase()} • ${rule.metricName.toUpperCase()} RULE`;
    this.rulePrompt.innerHTML = `${rule.phrasePrefix} <span class="highlight">${rule.boundary} ${rule.unit}</span>`;

    // Tutorial hint
    if (rule.tutorialHint && state.phase === 'configuring') {
      this.bannerTutorial.textContent = rule.tutorialHint;
      this.bannerTutorial.classList.add('visible');
    } else {
      this.bannerTutorial.classList.remove('visible');
    }

    // Expression preview & control states
    const sym = partsToSymbol(state.gate.circle, state.gate.ray);
    this.exprBadge.textContent = `${rule.variable} ${sym} ${state.gate.boundary}`;

    const isClosed = state.gate.circle === 'closed';
    this.btnCircleIcon.className = `circle-icon ${isClosed ? 'closed' : 'open'}`;
    this.btnCircleLabel.textContent = isClosed ? 'CLOSED (≤ / ≥)' : 'OPEN (< / >)';
    this.btnCircle.classList.toggle('active', isClosed);

    const isRight = state.gate.ray === 'right';
    this.btnRayLabel.textContent = isRight ? 'RAY RIGHT ▶' : '◀ RAY LEFT';
    this.btnRay.classList.toggle('active', isRight);

    const editable = state.phase === 'configuring' && !state.gate.locked;
    this.btnCircle.disabled = !editable;
    this.btnRay.disabled = !editable;
    this.btnLock.disabled = !editable;
    this.btnLock.textContent = state.gate.locked ? 'GATE LOCKED ✓' : 'LOCK GATE';
    this.consoleDeck.classList.toggle('locked', state.gate.locked);

    this.renderNumberLine(rule, state.gate.boundary, state.gate.circle, state.gate.ray, state.gate.locked);
  }

  private renderNumberLine(
    rule: WaveRule,
    boundary: number,
    circle: CircleType,
    ray: RayDir,
    locked: boolean
  ): void {
    const W = 880;
    const padX = 44;
    const y = 30;
    const usable = W - padX * 2;
    const { minTick, maxTick, tickStep } = rule;
    const span = Math.max(1, maxTick - minTick);
    const valToX = (v: number) => padX + ((v - minTick) / span) * usable;
    const bx = valToX(boundary);

    const rayColor = locked ? '#10b981' : '#22d3ee';
    const rayGlow = locked ? 'rgba(16, 185, 129, 0.45)' : 'rgba(34, 211, 238, 0.45)';

    let ticksSvg = '';
    for (let v = minTick; v <= maxTick; v += tickStep) {
      const tx = valToX(v);
      const isSelected = v === boundary;
      ticksSvg += `
        <line x1="${tx}" y1="${y - 9}" x2="${tx}" y2="${y + 9}" stroke="${isSelected ? '#fde047' : '#7dd3fc'}" stroke-width="${isSelected ? 3 : 2}" stroke-linecap="round" />
        <text x="${tx}" y="${y + 29}" text-anchor="middle" fill="${isSelected ? '#fde047' : '#e0f2fe'}" font-family="VarelaRound, sans-serif" font-size="${isSelected ? 17 : 15}" font-weight="700">${v}</text>
      `;
    }

    // Ray line & arrow tip
    const rayStartX = bx;
    const rayEndX = ray === 'right' ? W - 14 : 14;
    const arrowPts =
      ray === 'right'
        ? `${W - 8},${y} ${W - 24},${y - 10} ${W - 24},${y + 10}`
        : `8,${y} 24,${y - 10} 24,${y + 10}`;

    const circleFill = circle === 'closed' ? rayColor : '#0c2444';

    this.nlSvg.innerHTML = `
      <!-- Base blueprint axis -->
      <line x1="20" y1="${y}" x2="${W - 20}" y2="${y}" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="5" stroke-linecap="round" />
      <polygon points="10,${y} 22,${y - 6} 22,${y + 6}" fill="#38bdf8" fill-opacity="0.55" />
      <polygon points="${W - 10},${y} ${W - 22},${y - 6} ${W - 22},${y + 6}" fill="#38bdf8" fill-opacity="0.55" />

      <!-- Glowing Laser Acceptance Ray -->
      <line x1="${rayStartX}" y1="${y}" x2="${rayEndX}" y2="${y}" stroke="${rayGlow}" stroke-width="18" stroke-linecap="round" />
      <line x1="${rayStartX}" y1="${y}" x2="${rayEndX}" y2="${y}" stroke="${rayColor}" stroke-width="7" stroke-linecap="round" />
      <polygon points="${arrowPts}" fill="${rayColor}" />

      <!-- Ticks & labels -->
      ${ticksSvg}

      <!-- Boundary Ring (Open vs Closed) -->
      <circle cx="${bx}" cy="${y}" r="14" fill="${circleFill}" stroke="#fef08a" stroke-width="4.5" />
      ${circle === 'open' ? `<circle cx="${bx}" cy="${y}" r="9" fill="#0c2444" stroke="${rayColor}" stroke-width="2.5" />` : ''}
    `;
  }
}
