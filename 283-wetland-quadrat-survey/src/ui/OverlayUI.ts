import type { AudioController } from '../audio';
import { computeSampleStats } from '../data/rounds';
import type {
  ConservationQuestion,
  GameStateSnapshot,
  ReserveData,
  RoundScoreBreakdown,
  UpgradeState,
} from '../types';

export interface OverlayCallbacks {
  onStartGame: () => void;
  onRandomizeCoord: () => void;
  onDropQuadrat: () => void;
  onSubmitScaling: (reserveId: 'A' | 'B', estimate: number) => void;
  onContinueAfterScaling: (reserveId: 'A' | 'B') => void;
  onAnswerConservation: (choiceId: string) => void;
  onContinueAfterDotPlot: () => void;
  onBuyUpgrade: (upgrade: 'range' | 'bias' | 'wide') => void;
  onNextRound: () => void;
  onRestartGame: () => void;
}

export class OverlayUI {
  private audio: AudioController;
  private cb: OverlayCallbacks;

  private titleScreen: HTMLElement;
  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private hudToast: HTMLElement;
  private modalRoot: HTMLElement;

  private hudRound: HTMLElement;
  private hudReserve: HTMLElement;
  private hudQuadrats: HTMLElement;
  private hudBias: HTMLElement;
  private hudGrants: HTMLElement;
  private btnMute: HTMLButtonElement;
  private btnHelp: HTMLButtonElement;
  private btnStart: HTMLButtonElement;
  private btnRandomize: HTMLButtonElement;
  private btnDrop: HTMLButtonElement;
  private dockCoord: HTMLElement;
  private dockHint: HTMLElement;

  private toastTimer: number | null = null;
  private isTouch = false;

  constructor(audio: AudioController, callbacks: OverlayCallbacks) {
    this.audio = audio;
    this.cb = callbacks;
    this.isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

    this.titleScreen = document.getElementById('title-screen')!;
    this.hudTop = document.getElementById('hud-top')!;
    this.hudBottom = document.getElementById('hud-bottom')!;
    this.hudToast = document.getElementById('hud-toast')!;
    this.modalRoot = document.getElementById('modal-root')!;

    this.hudRound = document.getElementById('hud-round')!;
    this.hudReserve = document.getElementById('hud-reserve')!;
    this.hudQuadrats = document.getElementById('hud-quadrats')!;
    this.hudBias = document.getElementById('hud-bias')!;
    this.hudGrants = document.getElementById('hud-grants')!;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
    this.btnStart = document.getElementById('btn-start-game') as HTMLButtonElement;
    this.btnRandomize = document.getElementById('btn-randomize') as HTMLButtonElement;
    this.btnDrop = document.getElementById('btn-drop') as HTMLButtonElement;
    this.dockCoord = document.getElementById('dock-coord')!;
    this.dockHint = document.getElementById('dock-hint')!;

    this.bindStaticControls();
    this.updateMuteLabel();
  }

  private bindStaticControls(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.cb.onStartGame();
    });

    this.btnRandomize.addEventListener('click', () => {
      this.audio.playClick();
      this.cb.onRandomizeCoord();
    });

    this.btnDrop.addEventListener('click', () => {
      this.audio.playClick();
      this.cb.onDropQuadrat();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    this.btnHelp.addEventListener('click', () => {
      this.audio.playClick();
      this.showHelpModal();
    });
  }

  private updateMuteLabel(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'SFX Off' : 'SFX On';
  }

  public showTitle(): void {
    this.titleScreen.classList.remove('hidden');
    this.hudTop.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.hideModal();
  }

  public showGameplayHud(showDock: boolean): void {
    this.titleScreen.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    if (showDock) {
      this.hudBottom.classList.remove('hidden');
    } else {
      this.hudBottom.classList.add('hidden');
    }
  }

  public updateHud(snapshot: GameStateSnapshot, reserveName: string, cellDesc: string, canDrop: boolean): void {
    this.hudRound.textContent = `${snapshot.roundNumber} / ${snapshot.totalRounds}`;
    this.hudReserve.textContent = reserveName;
    this.hudReserve.className = `hud-val ${snapshot.activeReserve === 'A' ? 'emerald' : 'teal'}`;
    this.hudQuadrats.textContent = `${snapshot.samplesCollected} / ${snapshot.sampleTarget}`;

    if (snapshot.biasTrapsHit === 0) {
      this.hudBias.textContent = '0 Clean';
      this.hudBias.className = 'hud-val emerald';
    } else {
      this.hudBias.textContent = `${snapshot.biasTrapsHit} Skewed`;
      this.hudBias.className = 'hud-val amber';
    }

    this.hudGrants.textContent = `$${snapshot.grants}`;
    this.dockCoord.textContent = `Drone at ${snapshot.player.coord} · ${cellDesc}`;
    this.dockHint.textContent = this.isTouch
      ? 'Tap any reachable interior marsh tile to sample, or tap Randomize Coord.'
      : 'Click a tile or use WASD/Arrows + Space to drop a quadrat (R = Randomize). Avoid shoreline docks!';
    this.btnDrop.disabled = !canDrop;
  }

  public showToast(message: string, variant: 'info' | 'warn' = 'info', durationMs = 2600): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.hudToast.textContent = message;
    this.hudToast.className = variant === 'warn' ? 'warn' : '';
    this.hudToast.classList.remove('hidden');

    this.toastTimer = window.setTimeout(() => {
      this.hudToast.classList.add('hidden');
      this.toastTimer = null;
    }, durationMs);
  }

  public hideModal(): void {
    this.modalRoot.classList.add('hidden');
    this.modalRoot.innerHTML = '';
  }

  public showScalingModal(reserve: ReserveData): void {
    const stats = computeSampleStats(reserve.samples);
    const scaledEstimate = Math.round(stats.mean * reserve.totalQuadrats);
    const defaultSlider = Math.max(60, Math.min(800, Math.round(scaledEstimate / 10) * 10));

    const chipsHtml = reserve.samples
      .map(
        (s) =>
          `<div class="sample-chip ${s.isBiasTrap ? 'biased' : ''}">
            <strong>${s.coordLabel}</strong>: ${s.frogCount} frogs${s.isBiasTrap ? ' (BIAS)' : ''}
          </div>`,
      )
      .join('');

    this.modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Step 2 · Proportional Population Scaling</div>
            <h2 class="modal-title">${reserve.name} — Estimate Total Frogs</h2>
          </div>
        </div>

        <div class="sample-chips">${chipsHtml}</div>

        <div class="formula-box">
          <div>
            <div class="hud-label">Sample Mean (Frogs / Quadrat)</div>
            <div class="formula-eq">${stats.sum} frogs ÷ ${stats.count} quadrats = <span style="color:var(--emerald-bright)">${stats.mean}</span></div>
          </div>
          <div>
            <div class="hud-label">Scale Up To Whole Reserve</div>
            <div class="formula-eq">${stats.mean} × ${reserve.totalQuadrats} quadrats ≈ ?</div>
          </div>
        </div>

        <div class="slider-panel" id="scaling-input-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span style="font-size:14px; color:var(--cream);">Set your total frog population estimate for <strong>${reserve.name}</strong>:</span>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-secondary btn-small" id="btn-step-minus">-20</button>
              <button class="btn btn-secondary btn-small" id="btn-step-plus">+20</button>
            </div>
          </div>
          <div class="slider-row">
            <input type="range" id="scale-slider" min="60" max="800" step="5" value="${defaultSlider}" />
            <input type="number" id="scale-number" class="num-input" min="60" max="960" value="${defaultSlider}" />
          </div>
        </div>

        <div id="scaling-feedback" class="hidden"></div>

        <div class="modal-footer">
          <button class="btn btn-primary" id="btn-submit-scale">Lock In Estimate</button>
          <button class="btn btn-amber hidden" id="btn-continue-scale">Continue →</button>
        </div>
      </div>
    `;

    this.modalRoot.classList.remove('hidden');

    const slider = document.getElementById('scale-slider') as HTMLInputElement;
    const numInput = document.getElementById('scale-number') as HTMLInputElement;
    const btnMinus = document.getElementById('btn-step-minus') as HTMLButtonElement;
    const btnPlus = document.getElementById('btn-step-plus') as HTMLButtonElement;
    const btnSubmit = document.getElementById('btn-submit-scale') as HTMLButtonElement;
    const btnContinue = document.getElementById('btn-continue-scale') as HTMLButtonElement;

    const syncValue = (val: number) => {
      const clamped = Math.max(60, Math.min(960, Math.round(val)));
      slider.value = String(Math.min(800, clamped));
      numInput.value = String(clamped);
    };

    slider.addEventListener('input', () => syncValue(Number(slider.value)));
    numInput.addEventListener('input', () => syncValue(Number(numInput.value) || 60));
    btnMinus.addEventListener('click', () => {
      this.audio.playClick();
      syncValue(Number(numInput.value) - 20);
    });
    btnPlus.addEventListener('click', () => {
      this.audio.playClick();
      syncValue(Number(numInput.value) + 20);
    });

    btnSubmit.addEventListener('click', () => {
      const estimate = Number(numInput.value) || scaledEstimate;
      this.cb.onSubmitScaling(reserve.id, estimate);

      const errPct = Math.round((Math.abs(estimate - reserve.truePopulation) / Math.max(1, reserve.truePopulation)) * 100);
      const accuracyPct = Math.max(0, 100 - errPct);
      const isGood = accuracyPct >= 82;

      const fb = document.getElementById('scaling-feedback')!;
      fb.className = `feedback-box ${isGood ? '' : 'warn'}`;
      fb.innerHTML = `
        <strong>Estimate Locked: ${estimate} frogs</strong> · <strong>True Reserve Population: ${reserve.truePopulation} frogs</strong>
        <br/>
        Formula check: <code>${stats.mean} × ${reserve.totalQuadrats} = ${scaledEstimate}</code> · Accuracy: <strong>${accuracyPct}%</strong>
        ${
          stats.biasCount > 0
            ? `<br/><span style="color:#fde68a;">Convenience-Bias Note: ${stats.biasCount} shoreline dock sample(s) inflated your sample mean above the true interior mean (${reserve.trueMean}).</span>`
            : `<br/><span style="color:#a7f3d0;">Clean random sample! Unbiased interior quadrats gave a reliable population estimate.</span>`
        }
      `;

      slider.disabled = true;
      numInput.disabled = true;
      btnMinus.disabled = true;
      btnPlus.disabled = true;
      btnSubmit.classList.add('hidden');
      btnContinue.classList.remove('hidden');
      btnContinue.textContent = reserve.id === 'A' ? 'Survey Reserve B →' : 'Compare Dot Plots →';
    });

    btnContinue.addEventListener('click', () => {
      this.audio.playClick();
      this.cb.onContinueAfterScaling(reserve.id);
    });
  }

  public showDotPlotModal(
    reserveA: ReserveData,
    reserveB: ReserveData,
    question: ConservationQuestion,
  ): void {
    const statsA = computeSampleStats(reserveA.samples);
    const statsB = computeSampleStats(reserveB.samples);
    const maxVal = Math.max(12, statsA.max + 1, statsB.max + 1);
    const svgHtml = this.buildDotPlotSvg(reserveA, reserveB, statsA, statsB, maxVal);

    const choicesHtml = question.choices
      .map(
        (c) => `<button class="choice-btn" data-choice="${c.id}">${c.label}</button>`,
      )
      .join('');

    this.modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Step 3 · ${question.focusLabel}</div>
            <h2 class="modal-title">Reserve Dot Plot Comparison</h2>
          </div>
        </div>

        <div class="dotplot-wrap">
          <div class="dotplot-legend">
            <div style="display:flex; gap:12px; flex-wrap:wrap;">
              <span class="legend-item"><span class="legend-dot" style="background:#34d399;"></span>${reserveA.name}</span>
              <span class="legend-item"><span class="legend-dot" style="background:#38bdf8;"></span>${reserveB.name}</span>
            </div>
            <div style="display:flex; gap:12px; flex-wrap:wrap; font-size:12px;">
              <span>┆ Dashed = Mean</span>
              <span>◆ Diamond = Median</span>
              <span>━ Bar = IQR Spread</span>
            </div>
          </div>
          ${svgHtml}
        </div>

        <div class="stats-grid">
          <div class="stat-card" style="border-color: rgba(52, 211, 153, 0.45);">
            <h4 style="color:#6ee7b7;">${reserveA.name}</h4>
            <div class="stat-metrics">
              <span>Mean: <strong>${statsA.mean}</strong></span>
              <span>Median: <strong>${statsA.median}</strong></span>
              <span>Range: <strong>${statsA.range}</strong></span>
              <span>IQR: <strong>${statsA.iqr}</strong></span>
            </div>
          </div>
          <div class="stat-card" style="border-color: rgba(56, 189, 248, 0.45);">
            <h4 style="color:#7dd3fc;">${reserveB.name}</h4>
            <div class="stat-metrics">
              <span>Mean: <strong>${statsB.mean}</strong></span>
              <span>Median: <strong>${statsB.median}</strong></span>
              <span>Range: <strong>${statsB.range}</strong></span>
              <span>IQR: <strong>${statsB.iqr}</strong></span>
            </div>
          </div>
        </div>

        <div class="question-box">
          <p class="question-prompt">${question.prompt}</p>
          <div class="choice-list" id="conservation-choices">${choicesHtml}</div>
        </div>

        <div id="dotplot-feedback" class="hidden"></div>

        <div class="modal-footer">
          <button class="btn btn-primary hidden" id="btn-dotplot-next">View Field Grants &amp; Upgrades →</button>
        </div>
      </div>
    `;

    this.modalRoot.classList.remove('hidden');

    const buttons = Array.from(
      this.modalRoot.querySelectorAll<HTMLButtonElement>('#conservation-choices .choice-btn'),
    );
    const feedbackEl = document.getElementById('dotplot-feedback')!;
    const btnNext = document.getElementById('btn-dotplot-next') as HTMLButtonElement;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosenId = btn.dataset.choice!;
        const isCorrect = chosenId === question.correctChoiceId;
        this.cb.onAnswerConservation(chosenId);

        buttons.forEach((b) => {
          b.disabled = true;
          if (b.dataset.choice === question.correctChoiceId) {
            b.classList.add('correct');
          } else if (b === btn && !isCorrect) {
            b.classList.add('wrong');
          }
        });

        feedbackEl.className = `feedback-box ${isCorrect ? '' : 'warn'}`;
        feedbackEl.innerHTML = `
          <strong>${isCorrect ? 'Evidence-Backed Call! +$120 Grant Bonus' : 'Review the Dot Plots:'}</strong>
          <br/>${question.explanation}
        `;
        btnNext.classList.remove('hidden');
      });
    });

    btnNext.addEventListener('click', () => {
      this.audio.playClick();
      this.cb.onContinueAfterDotPlot();
    });
  }

  private buildDotPlotSvg(
    reserveA: ReserveData,
    reserveB: ReserveData,
    statsA: ReturnType<typeof computeSampleStats>,
    statsB: ReturnType<typeof computeSampleStats>,
    maxVal: number,
  ): string {
    const W = 640;
    const H = 200;
    const padL = 34;
    const padR = 24;
    const plotW = W - padL - padR;
    const xOf = (val: number) => padL + (val / maxVal) * plotW;

    const axisY_A = 74;
    const axisY_B = 160;

    const renderDots = (samples: ReserveData['samples'], baseY: number, color: string) => {
      const counts = new Map<number, number>();
      return samples
        .map((s) => {
          const stack = counts.get(s.frogCount) ?? 0;
          counts.set(s.frogCount, stack + 1);
          const cx = xOf(s.frogCount);
          const cy = baseY - 12 - stack * 15;
          const stroke = s.isBiasTrap ? '#fbbf24' : '#04211b';
          const sw = s.isBiasTrap ? 2.5 : 1.5;
          return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6.2" fill="${color}" stroke="${stroke}" stroke-width="${sw}" />`;
        })
        .join('');
    };

    const renderMarkers = (
      stats: ReturnType<typeof computeSampleStats>,
      baseY: number,
      color: string,
    ) => {
      const meanX = xOf(stats.mean);
      const medX = xOf(stats.median);
      const q1X = xOf(stats.q1);
      const q3X = xOf(stats.q3);
      return `
        <line x1="${q1X.toFixed(1)}" y1="${baseY + 8}" x2="${q3X.toFixed(1)}" y2="${baseY + 8}" stroke="${color}" stroke-width="4" stroke-linecap="round" opacity="0.85" />
        <line x1="${meanX.toFixed(1)}" y1="${baseY - 56}" x2="${meanX.toFixed(1)}" y2="${baseY + 4}" stroke="${color}" stroke-width="2" stroke-dasharray="4 3" />
        <polygon points="${medX.toFixed(1)},${baseY - 5} ${(medX + 5).toFixed(1)},${baseY} ${medX.toFixed(1)},${baseY + 5} ${(medX - 5).toFixed(1)},${baseY}" fill="#fef08a" stroke="#04211b" stroke-width="1" />
      `;
    };

    let ticks = '';
    for (let v = 0; v <= maxVal; v++) {
      const x = xOf(v).toFixed(1);
      ticks += `
        <line x1="${x}" y1="${axisY_A}" x2="${x}" y2="${axisY_A + 4}" stroke="#4b7b82" stroke-width="1" />
        <line x1="${x}" y1="${axisY_B}" x2="${x}" y2="${axisY_B + 5}" stroke="#649aa2" stroke-width="1" />
        <text x="${x}" y="${axisY_B + 22}" fill="#a7c9c3" font-size="11" text-anchor="middle" font-family="VarelaRound, sans-serif">${v}</text>
      `;
    }

    return `
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block; max-height:205px;">
        <text x="${padL}" y="16" fill="#6ee7b7" font-size="12" font-weight="bold" font-family="ChakraPetch, sans-serif">${reserveA.name.toUpperCase()}</text>
        <line x1="${padL}" y1="${axisY_A}" x2="${W - padR}" y2="${axisY_A}" stroke="#356168" stroke-width="1.5" />
        ${renderMarkers(statsA, axisY_A, '#34d399')}
        ${renderDots(reserveA.samples, axisY_A, '#34d399')}

        <text x="${padL}" y="102" fill="#7dd3fc" font-size="12" font-weight="bold" font-family="ChakraPetch, sans-serif">${reserveB.name.toUpperCase()}</text>
        <line x1="${padL}" y1="${axisY_B}" x2="${W - padR}" y2="${axisY_B}" stroke="#356168" stroke-width="1.5" />
        ${renderMarkers(statsB, axisY_B, '#38bdf8')}
        ${renderDots(reserveB.samples, axisY_B, '#38bdf8')}

        ${ticks}
        <text x="${W / 2}" y="${H - 3}" fill="#8bb4ae" font-size="11" text-anchor="middle" font-family="VarelaRound, sans-serif">Frogs per Quadrat</text>
      </svg>
    `;
  }

  public showRoundSummaryModal(
    breakdown: RoundScoreBreakdown,
    totalGrants: number,
    upgrades: UpgradeState,
    isFinalRound: boolean,
  ): void {
    const rangeCost = upgrades.droneRangeLevel === 1 ? 140 : 200;
    const rangeMaxed = upgrades.droneRangeLevel >= 3;
    const biasCost = 130;
    const wideCost = 180;

    this.modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Mission ${breakdown.roundNumber} Complete</div>
            <h2 class="modal-title">Field Grants &amp; Drone Upgrades</h2>
          </div>
          <div class="hud-pill" style="padding:6px 12px;">
            <div>
              <span class="hud-label">Available Grants</span>
              <span class="hud-val amber">$${totalGrants}</span>
            </div>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <h4 style="color:var(--emerald-bright);">Survey Accuracy</h4>
            <div style="font-size:13px; color:#d1fae5; line-height:1.5;">
              Reserve A Scaling: <strong>+${breakdown.scalingScoreA} pts</strong><br/>
              Reserve B Scaling: <strong>+${breakdown.scalingScoreB} pts</strong><br/>
              Conservation Call: <strong>${breakdown.conservationCorrect ? `+${breakdown.conservationBonus} pts` : '0 pts'}</strong>
            </div>
          </div>
          <div class="stat-card">
            <h4 style="color:var(--amber);">Grant Payout</h4>
            <div style="font-size:13px; color:#fef3c7; line-height:1.5;">
              Bias Penalty: <strong>-${breakdown.biasPenalty} pts</strong><br/>
              Mission Score: <strong>${breakdown.totalRoundScore} pts</strong><br/>
              Field Grants Earned: <strong style="color:var(--amber);">+$${breakdown.grantsEarned}</strong>
            </div>
          </div>
        </div>

        ${
          !isFinalRound
            ? `
          <div class="upgrade-grid">
            <div class="upgrade-card">
              <div>
                <div class="upgrade-title">Extended Drone Range (Lv ${upgrades.droneRangeLevel}/3)</div>
                <div class="upgrade-desc">Unlock deep interior Rows 1–2 and boost drone flight speed across the marsh.</div>
              </div>
              <button class="btn btn-secondary btn-small" id="buy-range" ${rangeMaxed || totalGrants < rangeCost ? 'disabled' : ''}>
                ${rangeMaxed ? 'Maxed Out' : `Upgrade · $${rangeCost}`}
              </button>
            </div>

            <div class="upgrade-card">
              <div>
                <div class="upgrade-title">Bias Detector Ping</div>
                <div class="upgrade-desc">Highlights convenience-bias shoreline traps with an amber warning pulse before sampling.</div>
              </div>
              <button class="btn btn-secondary btn-small" id="buy-bias" ${upgrades.biasDetector || totalGrants < biasCost ? 'disabled' : ''}>
                ${upgrades.biasDetector ? 'Installed' : `Install · $${biasCost}`}
              </button>
            </div>

            <div class="upgrade-card">
              <div>
                <div class="upgrade-title">Wide-Scan Stabilizer</div>
                <div class="upgrade-desc">Adds +1 bonus quadrat sample per reserve (larger sample = higher accuracy) &amp; faster scans.</div>
              </div>
              <button class="btn btn-secondary btn-small" id="buy-wide" ${upgrades.wideScan || totalGrants < wideCost ? 'disabled' : ''}>
                ${upgrades.wideScan ? 'Installed' : `Install · $${wideCost}`}
              </button>
            </div>
          </div>
        `
            : ''
        }

        <div class="modal-footer">
          <button class="btn btn-primary" id="btn-next-round">
            ${isFinalRound ? 'View Final Expedition Report →' : `Launch Mission ${breakdown.roundNumber + 1} →`}
          </button>
        </div>
      </div>
    `;

    this.modalRoot.classList.remove('hidden');

    document.getElementById('buy-range')?.addEventListener('click', () => this.cb.onBuyUpgrade('range'));
    document.getElementById('buy-bias')?.addEventListener('click', () => this.cb.onBuyUpgrade('bias'));
    document.getElementById('buy-wide')?.addEventListener('click', () => this.cb.onBuyUpgrade('wide'));
    document.getElementById('btn-next-round')?.addEventListener('click', () => {
      this.audio.playClick();
      this.cb.onNextRound();
    });
  }

  public showGameOverModal(totalScore: number, bestScore: number, totalGrants: number, totalBias: number): void {
    const rank =
      totalScore >= 2100
        ? 'Lead Wetland Ecologist'
        : totalScore >= 1450
          ? 'Senior Field Biologist'
          : 'Junior Marsh Surveyor';

    this.modalRoot.innerHTML = `
      <div class="modal-card" style="text-align:center;">
        <div class="title-badge">Expedition Complete</div>
        <h2 class="modal-title" style="font-size:30px; margin-bottom:8px;">${rank}</h2>
        <p style="color:var(--muted); margin:0 0 16px;">
          You completed all 3 wetland surveys using unbiased random sampling, proportional scaling, and dot-plot analysis.
        </p>

        <div class="stats-grid" style="text-align:left;">
          <div class="stat-card">
            <h4 style="color:var(--emerald-bright);">Expedition Score</h4>
            <div style="font-size:24px; font-family:var(--font-display);">${totalScore} pts</div>
            <div style="font-size:12px; color:var(--muted);">Best Record: ${bestScore} pts</div>
          </div>
          <div class="stat-card">
            <h4 style="color:var(--amber);">Field Record</h4>
            <div style="font-size:14px; color:#fef3c7; line-height:1.5;">
              Remaining Grants: <strong>$${totalGrants}</strong><br/>
              Total Bias Traps Hit: <strong>${totalBias}</strong>
            </div>
          </div>
        </div>

        <div class="modal-footer" style="justify-content:center;">
          <button class="btn btn-primary" id="btn-restart-expedition">Start New Expedition</button>
        </div>
      </div>
    `;

    this.modalRoot.classList.remove('hidden');
    document.getElementById('btn-restart-expedition')?.addEventListener('click', () => {
      this.audio.playClick();
      this.cb.onRestartGame();
    });
  }

  public showHelpModal(): void {
    // Only open help if no other gameplay modal is blocking
    if (!this.modalRoot.classList.contains('hidden')) return;

    this.modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Ecologist Field Guide</div>
            <h2 class="modal-title">How to Run an Unbiased Survey</h2>
          </div>
        </div>
        <div style="font-size:14px; line-height:1.55; color:#d1fae5; margin-bottom:16px;">
          <p><strong>1. Avoid Convenience Bias:</strong> Wooden shoreline boardwalks are easy to reach, but frogs cluster near the docks. Sampling boardwalk tiles inflates your mean and hurts accuracy.</p>
          <p><strong>2. Random Interior Quadrats:</strong> Tap interior marsh cells (or press <strong>Randomize Coord</strong> / <strong>R</strong>) to gather an unbiased random sample across the 8×8 grid.</p>
          <p><strong>3. Scale Up:</strong> Multiply your sample mean by <strong>64 total quadrats</strong> to estimate the full reserve frog population.</p>
          <p><strong>4. Compare Dot Plots:</strong> Use <strong>Center</strong> (Mean/Median) and <strong>Spread</strong> (Range/IQR) to make evidence-backed conservation calls and earn Drone Upgrade Grants.</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" id="btn-close-help">Back to Survey</button>
        </div>
      </div>
    `;
    this.modalRoot.classList.remove('hidden');
    document.getElementById('btn-close-help')?.addEventListener('click', () => {
      this.audio.playClick();
      this.hideModal();
    });
  }
}
