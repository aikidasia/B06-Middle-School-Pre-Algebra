import * as THREE from 'three';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { GameState, OrderSpec, PourOutcome } from './types';
import {
  CURATED_ORDERS,
  formatNum,
  formatVesselDims,
  formatVolume,
  generateEndlessOrder,
  shapeDisplayName,
  vesselVolumePi,
} from './orders';
import { FoundryScene } from './scene';
import { FoundryAudio } from './audio';
import type { GlassVessel3D } from './vessels';

interface SavedProgress {
  bestScore: number;
  bestStreak: number;
}

class MoltenVolumeFoundryGame {
  private canvas: HTMLCanvasElement;
  private foundry: FoundryScene;
  private audio: FoundryAudio;
  private timer = new THREE.Timer();
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  private paused = false;
  private rafId = 0;
  private currentOrder: OrderSpec = CURATED_ORDERS[0];
  private attemptsInShift = 0;
  private exactMatchesInShift = 0;
  private savedProgress: SavedProgress = { bestScore: 0, bestStreak: 0 };

  // Pour simulation state
  private pourProgress = 0;
  private pourStartFill = 0;
  private pourTargetFill = 0;
  private pourWillOverflow = false;
  private overflowTriggered = false;
  private pourDuration = 1.35;
  private sparkAccum = 0;

  // Projected 3D labels
  private worldLabelsEl: HTMLElement;
  private vesselLabelEls: HTMLElement[] = [];

  // DOM references
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private titleHint = document.getElementById('title-hint')!;
  private hudLayer = document.getElementById('hud-layer')!;
  private orderBadge = document.getElementById('order-badge')!;
  private orderModeBadge = document.getElementById('order-mode-badge')!;
  private orderTitle = document.getElementById('order-title')!;
  private orderPrompt = document.getElementById('order-prompt')!;
  private orderSourcePill = document.getElementById('order-source-pill')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private hudHeatFill = document.getElementById('hud-heat-fill') as HTMLElement;
  private btnPiMode = document.getElementById('btn-pi-mode') as HTMLButtonElement;
  private btnFormulas = document.getElementById('btn-formulas') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private formulaCard = document.getElementById('formula-card')!;
  private vesselDock = document.getElementById('vessel-dock')!;
  private puddleWarning = document.getElementById('puddle-warning')!;
  private btnPour = document.getElementById('btn-pour') as HTMLButtonElement;
  private feedbackBanner = document.getElementById('feedback-banner')!;
  private feedbackTitle = document.getElementById('feedback-title')!;
  private feedbackDetail = document.getElementById('feedback-detail')!;
  private btnNextOrder = document.getElementById('btn-next-order') as HTMLButtonElement;
  private btnRetryOrder = document.getElementById('btn-retry-order') as HTMLButtonElement;
  private completeOverlay = document.getElementById('complete-overlay')!;
  private sumScore = document.getElementById('sum-score')!;
  private sumStreak = document.getElementById('sum-streak')!;
  private sumAccuracy = document.getElementById('sum-accuracy')!;
  private btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  readonly state: GameState = {
    screen: 'title',
    score: 0,
    lives: 3,
    streak: 0,
    bestStreak: 0,
    orderIndex: 0,
    totalCuratedOrders: CURATED_ORDERS.length,
    endlessMode: false,
    selectedVesselIndex: 0,
    pourPhase: 'idle',
    poursDoneInOrder: 0,
    poursRequiredInOrder: 1,
    crucibleHeat: 0.42,
    puddleCount: 0,
    slowPourActive: false,
    piMode: 'pi',
    lastOutcome: null,
    player: {
      x: -4.0,
      y: 3.55,
      z: -0.1,
      selectedVessel: 'A',
    },
  };

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.worldLabelsEl = document.getElementById('world-labels')!;
    this.foundry = new FoundryScene(this.canvas);
    this.audio = new FoundryAudio();

    if (window.matchMedia('(pointer: coarse)').matches) {
      this.titleHint.textContent = 'Tap a glass vessel on the bench, then tap Pour Glaze';
    }

    this.bindEvents();
    this.exposeWindowHandle();
  }

  async boot(): Promise<void> {
    await Promise.all([
      this.foundry.loadAssetsAndWarmup(),
      this.audio.init(),
      document.fonts?.ready ?? Promise.resolve(),
      loadState<SavedProgress>('foundry_progress_v1', { bestScore: 0, bestStreak: 0 }).then((s) => {
        this.savedProgress = s;
      }),
    ]);

    // Stage Order 1 vessels behind the live title screen so the studio looks luminous right away
    this.loadOrder(0, false);

    // Flip start gate to ready
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Enter Foundry';
    this.btnStart.setAttribute('data-gate', 'ready');

    this.updateMuteLabel();
    this.timer.reset();
    this.loop(performance.now());
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.foundry.handleResize());

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.paused = false;
    });

    // Title start
    this.btnStart.addEventListener('click', () => this.startGame());

    // Canvas 3D vessel picking
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state.screen !== 'playing' || this.state.pourPhase !== 'idle') return;
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.foundry.camera);
      const hits = this.raycaster.intersectObjects(this.foundry.getHitMeshes(), false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.vesselIndex as number;
        if (typeof idx === 'number') {
          this.selectVessel(idx);
        }
      }
    });

    // HUD buttons
    this.btnPour.addEventListener('click', () => this.triggerPour());
    this.btnNextOrder.addEventListener('click', () => this.nextOrder());
    this.btnRetryOrder.addEventListener('click', () => this.retryOrder());

    this.btnPiMode.addEventListener('click', () => {
      this.audio.playClick();
      this.state.piMode = this.state.piMode === 'pi' ? 'decimal' : 'pi';
      this.btnPiMode.textContent = this.state.piMode === 'pi' ? 'Mode: π' : 'Mode: 3.14';
      this.btnPiMode.classList.toggle('active', this.state.piMode === 'pi');
      this.refreshOrderText();
    });

    this.btnFormulas.addEventListener('click', () => {
      this.audio.playClick();
      const hidden = this.formulaCard.classList.toggle('hidden');
      this.btnFormulas.classList.toggle('active', !hidden);
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    this.btnEndless.addEventListener('click', () => {
      this.audio.playClick();
      this.state.endlessMode = true;
      this.completeOverlay.classList.add('hidden');
      this.state.screen = 'playing';
      this.hudLayer.classList.remove('hidden');
      this.loadOrder(this.state.orderIndex + 1, true);
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.playClick();
      this.resetShift();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.state.screen === 'title') {
        if ((e.code === 'Space' || e.code === 'Enter') && !this.btnStart.disabled) {
          e.preventDefault();
          this.startGame();
        }
        return;
      }

      if (this.state.screen !== 'playing') return;

      if (e.code === 'Digit1' || e.code === 'KeyA') this.selectVessel(0);
      else if (e.code === 'Digit2' || e.code === 'KeyB') this.selectVessel(1);
      else if (e.code === 'Digit3' || e.code === 'KeyC') this.selectVessel(2);
      else if (e.code === 'Digit4' || e.code === 'KeyD') this.selectVessel(3);
      else if (e.code === 'Space') {
        e.preventDefault();
        if (this.state.pourPhase === 'idle') {
          this.triggerPour();
        } else if (this.state.pourPhase === 'result') {
          if (!this.btnNextOrder.classList.contains('hidden')) {
            this.nextOrder();
          } else if (!this.btnRetryOrder.classList.contains('hidden')) {
            this.retryOrder();
          }
        }
      } else if (e.code === 'Enter') {
        if (this.state.pourPhase === 'result' && !this.btnNextOrder.classList.contains('hidden')) {
          this.nextOrder();
        }
      } else if (e.code === 'KeyF') {
        this.btnFormulas.click();
      } else if (e.code === 'KeyP') {
        this.btnPiMode.click();
      } else if (e.code === 'KeyM') {
        this.btnMute.click();
      }
    });
  }

  private updateMuteLabel(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
    this.btnMute.classList.toggle('active', !muted);
  }

  startGame(): void {
    if (this.btnStart.disabled) return;
    this.audio.unlockAndStartBgm();
    this.audio.playClick();

    this.titleOverlay.classList.add('hidden');
    this.completeOverlay.classList.add('hidden');
    this.hudLayer.classList.remove('hidden');
    this.state.screen = 'playing';

    this.resetShift();
  }

  private resetShift(): void {
    this.state.score = 0;
    this.state.lives = 3;
    this.state.streak = 0;
    this.state.endlessMode = false;
    this.state.crucibleHeat = 0.42;
    this.state.puddleCount = 0;
    this.state.slowPourActive = false;
    this.attemptsInShift = 0;
    this.exactMatchesInShift = 0;
    this.foundry.clearPuddles();
    this.foundry.setHeat(this.state.crucibleHeat);

    this.completeOverlay.classList.add('hidden');
    this.hudLayer.classList.remove('hidden');
    this.state.screen = 'playing';

    this.loadOrder(0, false);
    this.syncStatsHud();
  }

  private loadOrder(index: number, endless: boolean): void {
    this.state.orderIndex = index;
    this.state.endlessMode = endless;
    this.currentOrder = endless
      ? generateEndlessOrder(index + 1)
      : CURATED_ORDERS[Math.min(index, CURATED_ORDERS.length - 1)];

    this.state.pourPhase = 'idle';
    this.state.poursDoneInOrder = 0;
    this.state.poursRequiredInOrder = this.currentOrder.pourSteps;
    this.state.lastOutcome = null;

    this.foundry.buildOrderVessels(this.currentOrder);
    this.hideFeedback();
    this.buildVesselDockAndLabels();
    this.selectVessel(0, true);
    this.refreshOrderText();
    this.updatePourButton();
    this.syncStatsHud();
  }

  private buildVesselDockAndLabels(): void {
    this.vesselDock.innerHTML = '';
    this.worldLabelsEl.innerHTML = '';
    this.vesselLabelEls = [];

    const isTouch = window.matchMedia('(pointer: coarse)').matches;

    this.currentOrder.candidates.forEach((cand, idx) => {
      // Bottom dock button
      const btn = document.createElement('button');
      btn.className = 'vessel-btn';
      btn.dataset.index = String(idx);
      const keyHint = isTouch ? '' : ` [${idx + 1}]`;
      btn.innerHTML = `
        <span class="vb-head"><span>Mold ${cand.label} • ${shapeDisplayName(cand.shape)}</span><span style="margin-left:6px;opacity:0.78;">${keyHint}</span></span>
        <span class="vb-dims">${formatVesselDims(cand)}</span>
      `;
      btn.addEventListener('click', () => this.selectVessel(idx));
      this.vesselDock.appendChild(btn);

      // Floating 3D-projected tag under each glass vessel
      const tag = document.createElement('div');
      tag.className = 'vessel-tag';
      tag.innerHTML = `
        <div class="tag-id">${cand.label} • ${shapeDisplayName(cand.shape)}</div>
        <div class="tag-dims">${formatVesselDims(cand)}</div>
        <div class="tag-fill"></div>
      `;
      tag.addEventListener('click', () => {
        if (this.state.screen === 'playing' && this.state.pourPhase === 'idle') {
          this.selectVessel(idx);
        }
      });
      this.worldLabelsEl.appendChild(tag);
      this.vesselLabelEls.push(tag);
    });
  }

  private refreshOrderText(): void {
    const o = this.currentOrder;
    this.orderBadge.textContent = this.state.endlessMode
      ? `Endless #${this.state.orderIndex + 1}`
      : `Order ${this.state.orderIndex + 1} / ${CURATED_ORDERS.length}`;

    this.orderModeBadge.textContent = o.badge;
    this.orderModeBadge.className = `badge ${o.kind === 'discovery' ? 'discovery' : ''}`;
    this.orderTitle.textContent = o.title;
    this.orderPrompt.textContent = o.prompt;
    this.orderSourcePill.textContent =
      this.state.piMode === 'pi' ? o.sourceLabelPi : o.sourceLabelDecimal;
  }

  selectVessel(index: number, silent = false): void {
    if (this.state.pourPhase !== 'idle') return;
    const vessels = this.foundry.getVessels();
    if (index < 0 || index >= vessels.length) return;

    // If switching molds mid multi-pour discovery, reset previous mold fill cleanly
    if (this.state.poursDoneInOrder > 0 && index !== this.state.selectedVesselIndex) {
      vessels[this.state.selectedVesselIndex]?.setFillFraction(0);
      this.state.poursDoneInOrder = 0;
      this.updateVesselFillTag(this.state.selectedVesselIndex, 0);
    }

    this.state.selectedVesselIndex = index;
    this.state.player.selectedVessel = vessels[index].spec.id;

    vessels.forEach((v, i) => v.setSelected(i === index));

    const btns = this.vesselDock.querySelectorAll('.vessel-btn');
    btns.forEach((b, i) => b.classList.toggle('selected', i === index));
    this.vesselLabelEls.forEach((t, i) => t.classList.toggle('selected', i === index));

    if (!silent) this.audio.playSelect();
    this.updatePourButton();
  }

  private updatePourButton(): void {
    const busy = this.state.pourPhase !== 'idle';
    this.btnPour.disabled = busy;

    if (this.currentOrder.pourSteps > 1) {
      const stepNum = Math.min(this.currentOrder.pourSteps, this.state.poursDoneInOrder + 1);
      this.btnPour.textContent = `Pour Cone ${stepNum}/${this.currentOrder.pourSteps}`;
    } else {
      this.btnPour.textContent = 'Pour Glaze';
    }

    this.puddleWarning.classList.toggle('hidden', !this.state.slowPourActive);
  }

  triggerPour(): void {
    if (this.state.screen !== 'playing' || this.state.pourPhase !== 'idle') return;
    const vessel = this.getSelectedVessel();
    if (!vessel) return;

    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.hideFeedback();

    const stepVolPi = this.currentOrder.totalVolumePi / this.currentOrder.pourSteps;
    const vesselVolPi = vesselVolumePi(vessel.spec);
    const prevVolPi = stepVolPi * this.state.poursDoneInOrder;
    const nextVolPi = prevVolPi + stepVolPi;

    this.pourStartFill = Math.min(1, prevVolPi / vesselVolPi);
    const rawTarget = nextVolPi / vesselVolPi;
    this.pourWillOverflow = rawTarget > 1.015;
    this.pourTargetFill = Math.min(1, rawTarget);
    this.overflowTriggered = false;
    this.pourProgress = 0;

    // Overflow puddles on the workshop floor slow down the next pour's timing/speed!
    const baseDur = this.currentOrder.pourSteps > 1 ? 0.95 : 1.35;
    this.pourDuration = this.state.slowPourActive ? baseDur * 1.85 : baseDur;

    this.state.pourPhase = 'moving_to_vessel';
    this.foundry.moveCrucibleToVessel(vessel);
    this.updatePourButton();
  }

  private getSelectedVessel(): GlassVessel3D | undefined {
    return this.foundry.getVessels()[this.state.selectedVesselIndex];
  }

  private resolvePour(): void {
    this.audio.stopPourSound();
    this.foundry.setStreamActive(false);
    this.foundry.setCrucibleTilt(0);

    const vessel = this.getSelectedVessel();
    if (!vessel) {
      this.state.pourPhase = 'idle';
      return;
    }

    const vesselVolPi = vesselVolumePi(vessel.spec);
    const stepVolPi = this.currentOrder.totalVolumePi / this.currentOrder.pourSteps;
    const nextPoursDone = this.state.poursDoneInOrder + 1;
    const pouredVolPi = stepVolPi * nextPoursDone;
    const fillRatio = pouredVolPi / vesselVolPi;
    const mode = this.state.piMode;

    // 1. Check Overflow
    if (fillRatio > 1.015) {
      this.attemptsInShift++;
      this.state.streak = 0;
      this.state.crucibleHeat = Math.max(0.12, this.state.crucibleHeat - 0.22);
      this.foundry.setHeat(this.state.crucibleHeat);
      this.state.puddleCount++;
      this.state.slowPourActive = true;
      this.state.lastOutcome = 'overflow';
      this.state.pourPhase = 'result';

      const spilledPi = pouredVolPi - vesselVolPi;
      this.showFeedback(
        'overflow',
        'Molten Overflow!',
        `Mold ${vessel.spec.label} holds ${formatVolume(vesselVolPi, mode)}, but ${formatVolume(pouredVolPi, mode)} was poured (${formatVolume(spilledPi, mode)} spilled onto the floor — next pour slowed).`,
        false
      );
      this.syncStatsHud();
      this.foundry.returnCrucibleHome();
      return;
    }

    // 2. Intermediate step of a multi-pour discovery (e.g., Cone 1/3 or 2/3)
    if (nextPoursDone < this.currentOrder.pourSteps) {
      this.state.poursDoneInOrder = nextPoursDone;
      this.state.lastOutcome = 'step_complete';
      this.state.pourPhase = 'idle';
      this.audio.playSelect();
      this.updateVesselFillTag(this.state.selectedVesselIndex, fillRatio);

      const pct = Math.round(fillRatio * 100);
      this.showFeedback(
        'underfill',
        `Cone ${nextPoursDone} of ${this.currentOrder.pourSteps} Poured (${pct}% Full)`,
        `Now at ${formatVolume(pouredVolPi, mode)} inside Mold ${vessel.spec.label}. Pour the next cone!`,
        false,
        true
      );
      this.updatePourButton();
      return;
    }

    // 3. Final pour evaluation against targetFillRatio
    this.attemptsInShift++;
    const diff = Math.abs(fillRatio - this.currentOrder.targetFillRatio);
    this.updateVesselFillTag(this.state.selectedVesselIndex, fillRatio);

    if (diff < 0.025) {
      // EXACT MATCH!
      this.exactMatchesInShift++;
      this.state.streak++;
      this.state.bestStreak = Math.max(this.state.bestStreak, this.state.streak);
      const streakBonus = Math.min(150, (this.state.streak - 1) * 25);
      this.state.score += 100 + streakBonus;
      this.state.crucibleHeat = Math.min(1.0, this.state.crucibleHeat + 0.14);
      this.foundry.setHeat(this.state.crucibleHeat);

      // Clean pour cools/clears the slow puddle penalty
      this.state.slowPourActive = false;
      this.state.lastOutcome = 'exact';
      this.state.pourPhase = 'result';

      this.audio.playBell();
      this.foundry.spawnCelebrationBurst(vessel);
      this.foundry.returnCrucibleHome();

      const takeaway =
        mode === 'pi' ? this.currentOrder.mathTakeawayPi : this.currentOrder.mathTakeawayDecimal;
      this.showFeedback('exact', 'Exact Match! Studio Bell Rings', takeaway, true);

      // Save lifetime bests
      if (
        this.state.score > this.savedProgress.bestScore ||
        this.state.bestStreak > this.savedProgress.bestStreak
      ) {
        this.savedProgress = {
          bestScore: Math.max(this.savedProgress.bestScore, this.state.score),
          bestStreak: Math.max(this.savedProgress.bestStreak, this.state.bestStreak),
        };
        void saveState('foundry_progress_v1', this.savedProgress);
      }
      this.syncStatsHud();
    } else {
      // UNDERFILLED (oversized mold)
      this.state.streak = 0;
      this.state.crucibleHeat = Math.max(0.18, this.state.crucibleHeat - 0.08);
      this.foundry.setHeat(this.state.crucibleHeat);
      this.state.lastOutcome = 'underfill';
      this.state.pourPhase = 'result';

      this.audio.playUnderfill();
      this.foundry.returnCrucibleHome();

      const pct = Math.round(fillRatio * 100);
      const remainingPi = vesselVolPi - pouredVolPi;
      const fractionNote =
        Math.abs(fillRatio - 2 / 3) < 0.02
          ? ' (⅔ full)'
          : Math.abs(fillRatio - 1 / 3) < 0.02
            ? ' (⅓ full)'
            : Math.abs(fillRatio - 0.5) < 0.02
              ? ' (½ full)'
              : '';
      this.showFeedback(
        'underfill',
        `Underfilled — ${pct}% Full${fractionNote}`,
        `Mold ${vessel.spec.label} holds ${formatVolume(vesselVolPi, mode)}, leaving ${formatVolume(remainingPi, mode)} of empty space. Try a smaller vessel!`,
        false
      );
      this.syncStatsHud();
    }
  }

  private updateVesselFillTag(index: number, fillRatio: number): void {
    const tag = this.vesselLabelEls[index];
    if (!tag) return;
    const fillEl = tag.querySelector('.tag-fill');
    if (!fillEl) return;
    if (fillRatio <= 0.005) {
      fillEl.textContent = '';
    } else if (fillRatio > 1.01) {
      fillEl.textContent = 'OVERFLOW';
    } else {
      fillEl.textContent = `${Math.round(fillRatio * 100)}% full`;
    }
  }

  private showFeedback(
    kind: 'exact' | 'overflow' | 'underfill',
    title: string,
    detail: string,
    canAdvance: boolean,
    passiveStep = false
  ): void {
    this.feedbackBanner.className = `feedback-banner ${kind}`;
    this.feedbackTitle.textContent = title;
    this.feedbackDetail.textContent = detail;
    this.btnNextOrder.classList.toggle('hidden', !canAdvance);
    this.btnRetryOrder.classList.toggle('hidden', canAdvance || passiveStep);
    this.updatePourButton();
  }

  private hideFeedback(): void {
    this.feedbackBanner.classList.add('hidden');
  }

  retryOrder(): void {
    this.audio.playClick();
    for (let i = 0; i < this.foundry.getVessels().length; i++) {
      this.foundry.getVessels()[i].setFillFraction(0);
      this.updateVesselFillTag(i, 0);
    }
    this.state.poursDoneInOrder = 0;
    this.state.pourPhase = 'idle';
    this.hideFeedback();
    this.updatePourButton();
  }

  nextOrder(): void {
    this.audio.playClick();
    if (!this.state.endlessMode && this.state.orderIndex + 1 >= CURATED_ORDERS.length) {
      this.showCompletionModal();
      return;
    }
    this.loadOrder(this.state.orderIndex + 1, this.state.endlessMode);
  }

  private showCompletionModal(): void {
    this.state.screen = 'gameover';
    this.hudLayer.classList.add('hidden');
    this.completeOverlay.classList.remove('hidden');
    this.sumScore.textContent = String(this.state.score);
    this.sumStreak.textContent = String(this.state.bestStreak);
    const acc =
      this.attemptsInShift > 0
        ? Math.round((this.exactMatchesInShift / this.attemptsInShift) * 100)
        : 100;
    this.sumAccuracy.textContent = `${acc}%`;
  }

  private syncStatsHud(): void {
    this.hudScore.textContent = String(this.state.score);
    this.hudStreak.textContent = String(this.state.streak);
    const heatPct = Math.round(15 + this.state.crucibleHeat * 85);
    this.hudHeatFill.style.width = `${heatPct}%`;
    this.puddleWarning.classList.toggle('hidden', !this.state.slowPourActive);
  }

  /** Step simulation deterministically by dt seconds */
  stepSimulation(dt: number): void {
    const vessel = this.getSelectedVessel();

    if (this.state.pourPhase === 'moving_to_vessel' && vessel) {
      if (this.foundry.isCrucibleAtTarget()) {
        this.state.pourPhase = 'pouring';
        this.foundry.setCrucibleTilt(0.72);
        this.foundry.setStreamActive(true, vessel);
        this.audio.startPourSound();
      }
    } else if (this.state.pourPhase === 'pouring' && vessel) {
      this.pourProgress += dt / this.pourDuration;
      const t = Math.min(1, this.pourProgress);
      const currentFill = this.pourStartFill + (this.pourTargetFill - this.pourStartFill) * t;
      vessel.setFillFraction(currentFill);

      // Periodic sparks while pouring
      this.sparkAccum += dt;
      if (this.sparkAccum >= 0.09) {
        this.sparkAccum = 0;
        this.foundry.spawnPourSparks(vessel);
      }

      // Trigger overflow spill visuals & sizzle as soon as vessel hits brim
      if (this.pourWillOverflow && currentFill >= 0.99 && !this.overflowTriggered) {
        this.overflowTriggered = true;
        vessel.triggerOverflowFlash();
        this.foundry.spawnOverflowPuddle(vessel);
        this.audio.playOverflow();
        this.updateVesselFillTag(this.state.selectedVesselIndex, 1.2);
      }

      if (this.pourProgress >= 1.0) {
        this.resolvePour();
      }
    }

    this.foundry.update(dt, vessel);

    // Sync player position in window.game.state
    const cp = this.foundry.getCruciblePosition();
    this.state.player.x = Number(cp.x.toFixed(2));
    this.state.player.y = Number(cp.y.toFixed(2));
    this.state.player.z = Number(cp.z.toFixed(2));
  }

  private updateWorldLabels(): void {
    const show = this.state.screen === 'playing';
    this.worldLabelsEl.style.display = show ? 'block' : 'none';
    if (!show) return;

    const vessels = this.foundry.getVessels();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const proj = new THREE.Vector3();

    for (let i = 0; i < vessels.length; i++) {
      const el = this.vesselLabelEls[i];
      if (!el) continue;
      vessels[i].getWorldLabelPosition(proj);
      proj.project(this.foundry.camera);
      const sx = (proj.x * 0.5 + 0.5) * w;
      const sy = (-proj.y * 0.5 + 0.5) * h;
      el.style.left = `${Math.round(sx)}px`;
      el.style.top = `${Math.round(sy)}px`;
    }
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    if (this.paused) return;

    this.timer.update(now);
    const dt = Math.min(0.05, Math.max(0.001, this.timer.getDelta()));
    this.stepSimulation(dt);
    this.updateWorldLabels();
    this.foundry.render();
  };

  private exposeWindowHandle(): void {
    window.game = {
      state: this.state,
      sim: (seconds: number) => {
        const step = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / step));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(step);
        }
        this.updateWorldLabels();
        this.foundry.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.timer.reset();
      },
      selectVessel: (index: number) => this.selectVessel(index),
      triggerPour: () => this.triggerPour(),
      nextOrder: () => this.nextOrder(),
      startGame: () => this.startGame(),
    };
  }
}

const game = new MoltenVolumeFoundryGame();
void game.boot();
