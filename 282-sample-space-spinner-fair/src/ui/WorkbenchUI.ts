import {
  BoothConfig,
  BoothProgress,
  CompoundOutcome,
  DiagramMode,
  ScreenState,
} from '../types';
import {
  BOOTHS,
  buildCompoundOutcomes,
  evaluateConvergence,
  formatPct,
  generateTheoChoices,
  getStage1Weights,
  getTargetTheoretical,
} from '../booths';

export interface UIActions {
  onStart: () => void;
  onSelectBooth: (idx: number) => void;
  onSetDiagramMode: (mode: DiagramMode) => void;
  onToggleOutcomeSelect: (key: string) => void;
  onPickTheoChoice: (isCorrect: boolean, label: string) => void;
  onRunTrials: (count: number) => void;
  onResetTrials: () => void;
  onStampVerdict: (verdict: 'fair' | 'rigged') => void;
  onToggleMute: () => void;
  onSetCustomWeights: (weights: number[] | null) => void;
  onNextBooth: () => void;
  onRetryBooth: () => void;
  onPlayAgain: () => void;
}

export class WorkbenchUI {
  private actions: UIActions;
  private el: Record<string, HTMLElement>;

  constructor(actions: UIActions) {
    this.actions = actions;
    this.el = {
      titleOverlay: document.getElementById('title-overlay')!,
      titleHighscore: document.getElementById('title-highscore')!,
      hudRoot: document.getElementById('hud-root')!,
      boothTabs: document.getElementById('booth-tabs')!,
      hudScore: document.getElementById('hud-score')!,
      hudBadges: document.getElementById('hud-badges')!,
      btnMute: document.getElementById('btn-mute')!,
      boothTitle: document.getElementById('booth-title')!,
      targetPill: document.getElementById('target-pill')!,
      twistBanner: document.getElementById('twist-banner')!,
      lastResultChip: document.getElementById('last-result-chip')!,
      btnStampFair: document.getElementById('btn-stamp-fair')!,
      btnStampRigged: document.getElementById('btn-stamp-rigged')!,
      stampHintFair: document.getElementById('stamp-hint-fair')!,
      stampHintRigged: document.getElementById('stamp-hint-rigged')!,
      btnViewTree: document.getElementById('btn-view-tree')!,
      btnViewGrid: document.getElementById('btn-view-grid')!,
      step1Badge: document.getElementById('step1-badge')!,
      step2Badge: document.getElementById('step2-badge')!,
      instrTarget: document.getElementById('instr-target')!,
      mapperInstruction: document.getElementById('mapper-instruction')!,
      diagramViewport: document.getElementById('diagram-viewport')!,
      theoPrompt: document.getElementById('theo-prompt')!,
      theoChoices: document.getElementById('theo-choices')!,
      chartPanel: document.getElementById('chart-panel')!,
      trialCounter: document.getElementById('trial-counter')!,
      convergenceBadge: document.getElementById('convergence-badge')!,
      statExpPct: document.getElementById('stat-exp-pct')!,
      statTheoPct: document.getElementById('stat-theo-pct')!,
      statDrift: document.getElementById('stat-drift')!,
      barsContainer: document.getElementById('bars-container')!,
      tunerModal: document.getElementById('tuner-modal')!,
      tunerBody: document.getElementById('tuner-body')!,
      verdictModal: document.getElementById('verdict-modal')!,
      verdictSeal: document.getElementById('verdict-seal')!,
      verdictHeading: document.getElementById('verdict-heading')!,
      verdictExplanation: document.getElementById('verdict-explanation')!,
      verdictMetrics: document.getElementById('verdict-metrics')!,
      btnNextBooth: document.getElementById('btn-next-booth')!,
      gameoverModal: document.getElementById('gameover-modal')!,
      finaleHeading: document.getElementById('finale-heading')!,
      finaleScore: document.getElementById('finale-score')!,
      finaleSummary: document.getElementById('finale-summary')!,
    };

    this.bindEvents();
  }

  private bindEvents(): void {
    document.getElementById('btn-start')?.addEventListener('click', () => this.actions.onStart());
    document.getElementById('btn-view-tree')?.addEventListener('click', () => this.actions.onSetDiagramMode('tree'));
    document.getElementById('btn-view-grid')?.addEventListener('click', () => this.actions.onSetDiagramMode('grid'));
    document.getElementById('btn-trial-1')?.addEventListener('click', () => this.actions.onRunTrials(1));
    document.getElementById('btn-trial-10')?.addEventListener('click', () => this.actions.onRunTrials(10));
    document.getElementById('btn-trial-100')?.addEventListener('click', () => this.actions.onRunTrials(100));
    document.getElementById('btn-reset-trials')?.addEventListener('click', () => this.actions.onResetTrials());
    document.getElementById('btn-stamp-fair')?.addEventListener('click', () => this.actions.onStampVerdict('fair'));
    document.getElementById('btn-stamp-rigged')?.addEventListener('click', () => this.actions.onStampVerdict('rigged'));
    document.getElementById('btn-mute')?.addEventListener('click', () => this.actions.onToggleMute());
    document.getElementById('btn-tuner')?.addEventListener('click', () => this.el.tunerModal.classList.remove('hidden'));
    document.getElementById('btn-close-tuner')?.addEventListener('click', () => this.el.tunerModal.classList.add('hidden'));
    document.getElementById('btn-apply-tuner')?.addEventListener('click', () => this.el.tunerModal.classList.add('hidden'));
    document.getElementById('btn-restore-booth')?.addEventListener('click', () => this.actions.onSetCustomWeights(null));
    document.getElementById('btn-next-booth')?.addEventListener('click', () => {
      this.el.verdictModal.classList.add('hidden');
      this.actions.onNextBooth();
    });
    document.getElementById('btn-retry-booth')?.addEventListener('click', () => {
      this.el.verdictModal.classList.add('hidden');
      this.actions.onRetryBooth();
    });
    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.el.gameoverModal.classList.add('hidden');
      this.actions.onPlayAgain();
    });
  }

  public render(
    screen: ScreenState,
    booth: BoothConfig,
    progress: BoothProgress,
    allProgress: BoothProgress[],
    diagramMode: DiagramMode,
    score: number,
    highScore: number,
    muted: boolean,
    lastResultText: string | null
  ): void {
    // Screen visibility
    if (screen === 'title') {
      this.el.titleOverlay.classList.remove('hidden');
      this.el.hudRoot.classList.add('hud-hidden');
      this.el.titleHighscore.textContent = highScore > 0 ? `BEST AUDITOR SCORE: ${highScore} PTS` : '';
      return;
    }

    this.el.titleOverlay.classList.add('hidden');
    this.el.hudRoot.classList.remove('hud-hidden');

    // Top marquee tabs & stats
    this.renderBoothTabs(booth.index, allProgress);
    const badges = allProgress.filter((p) => p.audited && p.verdictCorrect).length;
    this.el.hudScore.textContent = String(score);
    this.el.hudBadges.textContent = `${badges}/${BOOTHS.length}`;
    this.el.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';

    // Stage banner
    this.el.boothTitle.textContent = booth.name;
    this.el.targetPill.textContent = `TARGET: ${booth.targetLabel}`;
    this.el.instrTarget.textContent = booth.targetLabel;

    // Twist banner
    if (booth.twist && progress.twistTriggered) {
      this.el.twistBanner.classList.remove('hidden');
      this.el.twistBanner.innerHTML = `<strong>${booth.twist.title}</strong> ${booth.twist.description}`;
    } else {
      this.el.twistBanner.classList.add('hidden');
    }

    // Last result chip
    if (lastResultText) {
      this.el.lastResultChip.classList.remove('hidden');
      this.el.lastResultChip.textContent = lastResultText;
    } else {
      this.el.lastResultChip.classList.add('hidden');
    }

    // Compute compound outcomes & convergence
    const outcomes = buildCompoundOutcomes(booth, progress.customStage1Weights);
    const conv = evaluateConvergence(outcomes, progress.counts, progress.trials);

    // Stamp button states (require >= 20 trials on official booth)
    const canStamp = progress.trials >= 20 && !progress.customStage1Weights;
    (this.el.btnStampFair as HTMLButtonElement).disabled = !canStamp;
    (this.el.btnStampRigged as HTMLButtonElement).disabled = !canStamp;
    const hint = progress.customStage1Weights
      ? 'Restore official booth'
      : progress.trials >= 20
        ? 'Ready to audit!'
        : `Need ${20 - progress.trials} more trials`;
    this.el.stampHintFair.textContent = hint;
    this.el.stampHintRigged.textContent = hint;

    // Diagram mode buttons
    this.el.btnViewTree.classList.toggle('active', diagramMode === 'tree');
    this.el.btnViewGrid.classList.toggle('active', diagramMode === 'grid');

    // Step badges
    this.el.step1Badge.classList.toggle('done', progress.theoLocked);
    this.el.step1Badge.textContent = progress.theoLocked ? '✓' : '1';
    this.el.step2Badge.classList.toggle('done', progress.trials >= 40);
    this.el.step2Badge.textContent = progress.trials >= 40 ? '✓' : '2';

    // Render Sample Space Diagram (Tree or Grid)
    if (diagramMode === 'tree') {
      this.renderTreeDiagram(booth, outcomes, progress);
    } else {
      this.renderOutcomeGrid(booth, outcomes, progress);
    }

    // Render Theoretical Lock-In Choices
    this.renderTheoChoices(booth, progress);

    // Render Live Frequency Bar Chart
    this.renderFrequencyBars(outcomes, progress, conv);

    // Render Tuner Modal Content
    this.renderTunerContent(booth, progress);
  }

  private renderBoothTabs(activeIdx: number, allProgress: BoothProgress[]): void {
    this.el.boothTabs.innerHTML = '';
    BOOTHS.forEach((b, idx) => {
      const p = allProgress[idx];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'booth-tab' + (idx === activeIdx ? ' active' : '') + (p.audited ? (p.verdictCorrect ? ' audited-ok' : ' audited-miss') : '');
      const status = p.audited ? (p.verdictCorrect ? ' ★' : ' !') : '';
      btn.textContent = `${b.shortName}${status}`;
      btn.addEventListener('click', () => this.actions.onSelectBooth(idx));
      this.el.boothTabs.appendChild(btn);
    });
  }

  private renderTreeDiagram(booth: BoothConfig, outcomes: CompoundOutcome[], progress: BoothProgress): void {
    const s1Weights = getStage1Weights(booth, progress.customStage1Weights);
    const s1Total = s1Weights.reduce((a, b) => a + b, 0);
    const s2Total = booth.stage2.outcomes.reduce((a, b) => a + b.advertisedWeight, 0);

    const wrap = document.createElement('div');
    wrap.className = 'tree-wrapper';

    booth.stage1.outcomes.forEach((s1, i1) => {
      const group = document.createElement('div');
      group.className = 'tree-branch-group';

      const s1Node = document.createElement('div');
      s1Node.className = 'tree-s1-node';
      s1Node.style.borderColor = s1.color;
      s1Node.innerHTML = `<span class="swatch" style="background:${s1.color}"></span><span class="node-lbl">${s1.label}</span><span class="node-frac">${s1Weights[i1]}/${s1Total}</span>`;

      const leavesCol = document.createElement('div');
      leavesCol.className = 'tree-leaves-col';

      const matching = outcomes.filter((o) => o.s1Id === s1.id);
      matching.forEach((o) => {
        const s2Obj = booth.stage2.outcomes.find((x) => x.id === o.s2Id)!;
        const selected = progress.selectedKeys.includes(o.key);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tree-leaf-btn' + (selected ? ' selected' : '') + (o.isFavorable && progress.theoLocked ? ' favorable-locked' : '');
        btn.innerHTML = `<span class="branch-arrow">─ ${s2Obj.advertisedWeight}/${s2Total} →</span><span class="leaf-name">${o.s1Short}+${o.s2Short}</span><span class="leaf-prob">${o.theoNum}/${o.theoDen}</span>`;
        btn.addEventListener('click', () => this.actions.onToggleOutcomeSelect(o.key));
        leavesCol.appendChild(btn);
      });

      group.appendChild(s1Node);
      group.appendChild(leavesCol);
      wrap.appendChild(group);
    });

    this.el.diagramViewport.innerHTML = '';
    this.el.diagramViewport.appendChild(wrap);
  }

  private renderOutcomeGrid(booth: BoothConfig, outcomes: CompoundOutcome[], progress: BoothProgress): void {
    const s1Weights = getStage1Weights(booth, progress.customStage1Weights);
    const s1Total = s1Weights.reduce((a, b) => a + b, 0);
    const s2Total = booth.stage2.outcomes.reduce((a, b) => a + b.advertisedWeight, 0);

    const table = document.createElement('table');
    table.className = 'outcome-grid-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    const corner = document.createElement('th');
    corner.className = 'grid-corner';
    corner.textContent = 'S1 \\ S2';
    headRow.appendChild(corner);

    booth.stage2.outcomes.forEach((s2) => {
      const th = document.createElement('th');
      th.innerHTML = `<span>${s2.label}</span><small>${s2.advertisedWeight}/${s2Total}</small>`;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    booth.stage1.outcomes.forEach((s1, i1) => {
      const tr = document.createElement('tr');
      const rowHead = document.createElement('th');
      rowHead.className = 'grid-row-head';
      rowHead.innerHTML = `<span class="swatch" style="background:${s1.color}"></span>${s1.label} <small>${s1Weights[i1]}/${s1Total}</small>`;
      tr.appendChild(rowHead);

      booth.stage2.outcomes.forEach((s2) => {
        const key = `${s1.id}|${s2.id}`;
        const o = outcomes.find((x) => x.key === key)!;
        const selected = progress.selectedKeys.includes(key);
        const td = document.createElement('td');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'grid-cell-btn' + (selected ? ' selected' : '') + (o.isFavorable && progress.theoLocked ? ' favorable-locked' : '');
        btn.innerHTML = `<strong>${o.s1Short}+${o.s2Short}</strong><span>${o.theoNum}/${o.theoDen}</span>`;
        btn.addEventListener('click', () => this.actions.onToggleOutcomeSelect(key));
        td.appendChild(btn);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    this.el.diagramViewport.innerHTML = '';
    this.el.diagramViewport.appendChild(table);
  }

  private renderTheoChoices(booth: BoothConfig, progress: BoothProgress): void {
    const target = getTargetTheoretical(booth, progress.customStage1Weights);
    const choices = generateTheoChoices(booth, progress.customStage1Weights);

    this.el.theoChoices.innerHTML = '';
    if (progress.theoLocked) {
      this.el.theoPrompt.textContent = 'Theoretical Locked:';
      const lockedPill = document.createElement('div');
      lockedPill.className = 'theo-locked-pill';
      lockedPill.textContent = `★ P(${booth.targetLabel}) = ${target.num}/${target.den} (${formatPct(target.prob)})`;
      this.el.theoChoices.appendChild(lockedPill);
      return;
    }

    this.el.theoPrompt.textContent = `Exact P(${booth.targetLabel}):`;
    choices.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-theo-choice';
      btn.textContent = `${c.label} (${c.pct.toFixed(1)}%)`;
      btn.addEventListener('click', () => this.actions.onPickTheoChoice(c.isCorrect, c.label));
      this.el.theoChoices.appendChild(btn);
    });
  }

  private renderFrequencyBars(
    outcomes: CompoundOutcome[],
    progress: BoothProgress,
    conv: ReturnType<typeof evaluateConvergence>
  ): void {
    this.el.trialCounter.textContent = `${progress.trials} TRIALS`;
    this.el.statExpPct.textContent = progress.trials > 0 ? formatPct(conv.targetExpProb) : '0.0%';
    this.el.statTheoPct.textContent = formatPct(conv.targetTheoProb);
    this.el.statDrift.textContent =
      progress.trials > 0 ? `${(conv.targetDrift * 100).toFixed(1)}%` : '—';

    this.el.chartPanel.classList.toggle('gold-converged', conv.converged);
    this.el.chartPanel.classList.toggle('rigged-alert', !conv.converged && conv.diverged);

    if (conv.converged) {
      this.el.convergenceBadge.className = 'convergence-badge gold';
      this.el.convergenceBadge.textContent = '★ GOLD CONVERGENCE!';
    } else if (conv.diverged) {
      this.el.convergenceBadge.className = 'convergence-badge alert';
      this.el.convergenceBadge.textContent = '⚠ ODDS MISMATCH!';
    } else {
      this.el.convergenceBadge.className = 'convergence-badge neutral';
      this.el.convergenceBadge.textContent = progress.trials < 40 ? 'RUN 40+ TRIALS' : 'TRACKING CURVE...';
    }

    // Scale bar widths so the highest expected/experimental value fits comfortably (max scale = 45%)
    const maxScale = Math.max(0.32, ...outcomes.map((o) => Math.max(o.theoProb * 1.45, progress.trials > 0 ? (progress.counts[o.key] || 0) / progress.trials : 0)));

    // Put favorable target outcomes first for instant readability
    const ordered = [...outcomes].sort((a, b) => Number(b.isFavorable) - Number(a.isFavorable));

    this.el.barsContainer.innerHTML = '';
    ordered.forEach((o) => {
      const count = progress.counts[o.key] || 0;
      const expProb = progress.trials > 0 ? count / progress.trials : 0;
      const expWidthPct = Math.min(100, (expProb / maxScale) * 100);
      const theoMarkerPct = Math.min(98, (o.theoProb / maxScale) * 100);
      const close = progress.trials >= 40 && Math.abs(expProb - o.theoProb) <= 0.045;

      const row = document.createElement('div');
      row.className = 'bar-row' + (o.isFavorable ? ' is-target' : '') + (conv.converged || close ? ' bar-gold' : '');

      row.innerHTML = `
        <div class="bar-label">
          <span class="swatch-sm" style="background:${o.s1Color}"></span>
          <span>${o.s1Short}+${o.s2Short}${o.isFavorable ? ' ★' : ''}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${expWidthPct.toFixed(1)}%"></div>
          <div class="bar-theo-line" style="left:${theoMarkerPct.toFixed(1)}%" title="Theoretical ${formatPct(o.theoProb)}"></div>
        </div>
        <div class="bar-nums">${formatPct(expProb)} <small>/ ${formatPct(o.theoProb)}</small></div>
      `;
      this.el.barsContainer.appendChild(row);
    });
  }

  private renderTunerContent(booth: BoothConfig, progress: BoothProgress): void {
    const weights = getStage1Weights(booth, progress.customStage1Weights);
    const total = weights.reduce((a, b) => a + b, 0);

    this.el.tunerBody.innerHTML = '';
    const title = document.createElement('div');
    title.className = 'tuner-section-title';
    title.textContent = `Stage 1: ${booth.stage1.name} (${progress.customStage1Weights ? 'CUSTOM SANDBOX' : 'OFFICIAL BOOTH'})`;
    this.el.tunerBody.appendChild(title);

    booth.stage1.outcomes.forEach((o, i) => {
      const row = document.createElement('div');
      row.className = 'tuner-row';
      row.innerHTML = `
        <span class="swatch" style="background:${o.color}"></span>
        <span class="tuner-name">${o.label}</span>
        <span class="tuner-frac">${weights[i]}/${total} (${((weights[i] / total) * 100).toFixed(0)}%)</span>
      `;
      const minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'btn-mini btn-wood';
      minus.textContent = '−';
      minus.disabled = weights[i] <= 1;
      minus.addEventListener('click', () => {
        const next = [...weights];
        next[i] = Math.max(1, next[i] - 1);
        this.actions.onSetCustomWeights(next);
      });

      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'btn-mini btn-brass';
      plus.textContent = '+';
      plus.disabled = weights[i] >= 6;
      plus.addEventListener('click', () => {
        const next = [...weights];
        next[i] = Math.min(6, next[i] + 1);
        this.actions.onSetCustomWeights(next);
      });

      row.appendChild(minus);
      row.appendChild(plus);
      this.el.tunerBody.appendChild(row);
    });
  }

  public showVerdictModal(
    booth: BoothConfig,
    playerVerdict: 'fair' | 'rigged',
    correct: boolean,
    expProb: number,
    theoProb: number,
    trials: number,
    pointsEarned: number,
    hasNextBooth: boolean
  ): void {
    const trueLabel = booth.isRigged ? 'RIGGED' : 'FAIR';
    this.el.verdictSeal.textContent = trueLabel;
    this.el.verdictSeal.className = `verdict-stamp-seal ${booth.isRigged ? 'rigged' : 'fair'}`;
    this.el.verdictHeading.textContent = correct
      ? `SPOT-ON AUDIT! +${pointsEarned} PTS`
      : `MISSED AUDIT! BOOTH WAS ${trueLabel}`;
    this.el.verdictExplanation.textContent = booth.auditExplanation;
    this.el.verdictMetrics.innerHTML = `
      <div class="vm-box"><span>Your Stamp</span><strong>${playerVerdict.toUpperCase()}</strong></div>
      <div class="vm-box"><span>Theoretical</span><strong>${formatPct(theoProb)}</strong></div>
      <div class="vm-box"><span>Experimental (${trials})</span><strong>${formatPct(expProb)}</strong></div>
    `;
    this.el.btnNextBooth.textContent = hasNextBooth ? 'NEXT BOOTH →' : 'VIEW FINAL REPORT →';
    this.el.verdictModal.classList.remove('hidden');
  }

  public showFinaleModal(score: number, badges: number, totalBooths: number): void {
    this.el.finaleHeading.textContent =
      badges === totalBooths ? 'MASTER FAIR-PLAY AUDITOR!' : 'CARNIVAL AUDIT COMPLETE!';
    this.el.finaleScore.textContent = `${score} PTS`;
    this.el.finaleSummary.textContent = `You earned ${badges} out of ${totalBooths} Carnival Auditor Badges by mapping compound sample spaces and testing the Law of Large Numbers across every booth!`;
    this.el.gameoverModal.classList.remove('hidden');
  }
}
