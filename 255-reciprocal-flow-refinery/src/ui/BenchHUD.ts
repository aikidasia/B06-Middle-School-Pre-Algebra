import type { PersistentRecords, RefineryStateSnapshot } from '../types';
import { formatMixedText, getValveUpgradeInfo } from '../math/fractions';
import { refineryAudio } from '../systems/audio';
import type { RefineryScene } from '../scenes/RefineryScene';

function fracHTML(num: number, den: number, cls = ''): string {
  return `<span class="frac ${cls}"><span class="num">${num}</span><span class="den">${den}</span></span>`;
}

export class BenchHUD {
  private topBar = document.getElementById('top-bar') as HTMLElement;
  private benchWrap = document.getElementById('bench-wrap') as HTMLElement;
  private overlayTitle = document.getElementById('overlay-title') as HTMLElement;
  private overlayGameOver = document.getElementById('overlay-gameover') as HTMLElement;

  private hudBatch = document.getElementById('hud-batch') as HTMLElement;
  private hudViscosity = document.getElementById('hud-viscosity') as HTMLElement;
  private hudScore = document.getElementById('hud-score') as HTMLElement;
  private hudStreak = document.getElementById('hud-streak') as HTMLElement;
  private hudCredits = document.getElementById('hud-credits') as HTMLElement;
  private btnUpgrade = document.getElementById('btn-upgrade') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private promptStrip = document.getElementById('prompt-strip') as HTMLElement;
  private cardStep1 = document.getElementById('card-step1') as HTMLElement;
  private cardStep2 = document.getElementById('card-step2') as HTMLElement;
  private cardStep3 = document.getElementById('card-step3') as HTMLElement;
  private tagStep1 = document.getElementById('tag-step1') as HTMLElement;
  private tagStep2 = document.getElementById('tag-step2') as HTMLElement;
  private tagStep3 = document.getElementById('tag-step3') as HTMLElement;

  private cdPreview = document.getElementById('cd-preview') as HTMLElement;
  private valCd = document.getElementById('val-cd') as HTMLElement;
  private btnCdDec = document.getElementById('btn-cd-dec') as HTMLButtonElement;
  private btnCdInc = document.getElementById('btn-cd-inc') as HTMLButtonElement;

  private eqInvert = document.getElementById('eq-invert') as HTMLElement;
  private btnInvert = document.getElementById('btn-invert') as HTMLButtonElement;

  private valQNum = document.getElementById('val-qnum') as HTMLElement;
  private valQDen = document.getElementById('val-qden') as HTMLElement;
  private valMixed = document.getElementById('val-mixed') as HTMLElement;
  private btnQNumDec = document.getElementById('btn-qnum-dec') as HTMLButtonElement;
  private btnQNumInc = document.getElementById('btn-qnum-inc') as HTMLButtonElement;
  private btnQDenDec = document.getElementById('btn-qden-dec') as HTMLButtonElement;
  private btnQDenInc = document.getElementById('btn-qden-inc') as HTMLButtonElement;

  private btnPour = document.getElementById('btn-pour') as HTMLButtonElement;
  private pourSpeedLbl = document.getElementById('pour-speed-lbl') as HTMLElement;

  private titleHighScore = document.getElementById('title-highscore') as HTMLElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private goScore = document.getElementById('go-score') as HTMLElement;
  private goBatches = document.getElementById('go-batches') as HTMLElement;
  private goBest = document.getElementById('go-best') as HTMLElement;

  private records: PersistentRecords = { highScore: 0, bestStreak: 0, totalBatches: 0 };

  public bind(scene: RefineryScene): void {
    this.btnStart.addEventListener('click', () => scene.startGame());
    this.btnRestart.addEventListener('click', () => scene.restartGame());

    this.btnCdDec.addEventListener('click', () => scene.adjustCommonDen(-1));
    this.btnCdInc.addEventListener('click', () => scene.adjustCommonDen(1));
    this.btnInvert.addEventListener('click', () => scene.invertValve());

    this.btnQNumDec.addEventListener('click', () => scene.adjustQuotient(-1, 0));
    this.btnQNumInc.addEventListener('click', () => scene.adjustQuotient(1, 0));
    this.btnQDenDec.addEventListener('click', () => scene.adjustQuotient(0, -1));
    this.btnQDenInc.addEventListener('click', () => scene.adjustQuotient(0, 1));

    this.btnPour.addEventListener('click', () => scene.triggerPour());
    this.btnUpgrade.addEventListener('click', () => scene.buyUpgrade());
    this.btnMute.addEventListener('click', () => {
      const muted = refineryAudio.toggleMute();
      this.btnMute.textContent = muted ? 'MUTE' : 'SFX';
    });

    // Keyboard shortcuts for fast desktop play
    window.addEventListener('keydown', (e) => {
      const snap = scene.getSnapshot();
      if (snap.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        scene.startGame();
        return;
      }
      if (snap.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        scene.restartGame();
        return;
      }
      if (snap.screen !== 'playing') return;
      if (e.key === 'i' || e.key === 'I') {
        scene.invertValve();
      } else if (e.key === 'Enter' && snap.valveInverted) {
        scene.triggerPour();
      } else if (e.key === 'ArrowLeft') {
        scene.adjustCommonDen(-1);
      } else if (e.key === 'ArrowRight') {
        scene.adjustCommonDen(1);
      } else if (e.key === 'ArrowUp' && snap.valveInverted) {
        scene.adjustQuotient(1, 0);
      } else if (e.key === 'ArrowDown' && snap.valveInverted) {
        scene.adjustQuotient(-1, 0);
      }
    });
  }

  public setRecords(rec: PersistentRecords): void {
    this.records = rec;
    this.titleHighScore.textContent = `BEST SHIFT SCORE: ${rec.highScore}`;
    this.goBest.textContent = String(rec.highScore);
  }

  public render(
    s: RefineryStateSnapshot,
    message?: string,
    tone: 'neutral' | 'ok' | 'err' = 'neutral',
  ): void {
    // Overlay visibility
    this.overlayTitle.classList.toggle('hidden', s.screen !== 'title');
    this.overlayGameOver.classList.toggle('hidden', s.screen !== 'gameover');
    const playingVisible = s.screen === 'playing';
    this.topBar.style.display = playingVisible ? 'flex' : 'none';
    this.benchWrap.style.display = playingVisible ? 'flex' : 'none';

    if (s.screen === 'gameover') {
      this.goScore.textContent = String(s.score);
      this.goBatches.textContent = String(s.batchesCleared);
      this.goBest.textContent = String(Math.max(this.records.highScore, s.score));
    }

    // Top telemetry
    this.hudBatch.textContent = `BATCH #${s.batchNumber}`;
    this.hudViscosity.textContent = s.isColdSyrup ? 'COLD SYRUP • SLOW' : 'STANDARD OIL';
    this.hudViscosity.classList.toggle('cold', s.isColdSyrup);
    this.hudScore.textContent = String(s.score);
    this.hudStreak.textContent = String(s.streak);
    this.hudCredits.textContent = `${s.credits} Cr`;

    const upg = getValveUpgradeInfo(s.valveLevel);
    if (upg.nextCost === null) {
      this.btnUpgrade.textContent = `VALVE MAX (${upg.flowMultiplier.toFixed(1)}×)`;
      this.btnUpgrade.disabled = true;
    } else {
      this.btnUpgrade.textContent = `VALVE LV.${upg.level} • +SPEED (${upg.nextCost} Cr)`;
      this.btnUpgrade.disabled = s.credits < upg.nextCost;
    }

    // Instruction prompt strip
    if (message) {
      this.promptStrip.textContent = message;
    }
    this.promptStrip.classList.toggle('feedback-ok', tone === 'ok');
    this.promptStrip.classList.toggle('feedback-err', tone === 'err');

    const busy = s.phase === 'pouring' || s.phase === 'result_ok' || s.phase === 'result_err';

    // Step 1: Common Denominator Gauge
    this.valCd.textContent = String(s.commonDen);
    if (s.gaugeAligned) {
      const tNum = (s.dividend.num * s.commonDen) / s.dividend.den;
      const vNum = (s.divisor.num * s.commonDen) / s.divisor.den;
      this.cdPreview.innerHTML =
        `${fracHTML(tNum, s.commonDen, 'emerald')}<span class="op-sym">÷</span>${fracHTML(vNum, s.commonDen, 'emerald')}`;
      this.tagStep1.textContent = 'LOCKED';
      this.tagStep1.classList.add('ok');
    } else {
      this.cdPreview.innerHTML =
        `${fracHTML(s.dividend.num, s.dividend.den, 'amber')}<span class="op-sym">÷</span>${fracHTML(s.divisor.num, s.divisor.den, 'cyan')}`;
      this.tagStep1.textContent = 'ALIGN';
      this.tagStep1.classList.remove('ok');
    }
    this.btnCdDec.disabled = busy || s.commonDen <= 2;
    this.btnCdInc.disabled = busy || s.commonDen >= 48;
    this.cardStep1.classList.toggle('active', !s.gaugeAligned && !busy);
    this.cardStep1.classList.toggle('done', s.gaugeAligned);

    // Step 2: Reciprocal Inverter Valve
    if (s.valveInverted) {
      this.eqInvert.innerHTML =
        `${fracHTML(s.dividend.num, s.dividend.den, 'amber')}<span class="op-sym">×</span>${fracHTML(s.divisor.den, s.divisor.num, 'emerald')}`;
      this.btnInvert.textContent = 'INVERTED';
      this.btnInvert.classList.add('emerald');
      this.tagStep2.textContent = 'FLIPPED';
      this.tagStep2.classList.add('ok');
    } else {
      this.eqInvert.innerHTML =
        `${fracHTML(s.dividend.num, s.dividend.den, 'amber')}<span class="op-sym">÷</span>${fracHTML(s.divisor.num, s.divisor.den, 'cyan')}`;
      this.btnInvert.textContent = 'INVERT ÷→×';
      this.btnInvert.classList.remove('emerald');
      this.tagStep2.textContent = 'FLIP';
      this.tagStep2.classList.remove('ok');
    }
    this.btnInvert.disabled = busy;
    this.cardStep2.classList.toggle('active', s.gaugeAligned && !s.valveInverted && !busy);
    this.cardStep2.classList.toggle('done', s.valveInverted);

    // Step 3: Quotient Input
    this.valQNum.textContent = String(s.quotientNum);
    this.valQDen.textContent = String(s.quotientDen);
    const mixedText = formatMixedText({ num: s.quotientNum, den: s.quotientDen });
    this.valMixed.innerHTML = `<div>= <b>${mixedText}</b></div><div>vials</div>`;

    const qLocked = busy || !s.valveInverted;
    this.btnQNumDec.disabled = qLocked || s.quotientNum <= 1;
    this.btnQNumInc.disabled = qLocked || s.quotientNum >= 60;
    this.btnQDenDec.disabled = qLocked || s.quotientDen <= 1;
    this.btnQDenInc.disabled = qLocked || s.quotientDen >= 36;
    this.tagStep3.textContent = s.valveInverted ? 'VERIFY' : 'LOCKED';
    this.tagStep3.classList.toggle('ok', s.phase === 'result_ok');
    this.cardStep3.classList.toggle('active', s.valveInverted && !busy);
    this.cardStep3.classList.toggle('done', s.phase === 'result_ok');

    // Step 4: Pour Trigger
    this.btnPour.disabled = qLocked;
    const effRate = (upg.flowMultiplier / (s.isColdSyrup ? 2.65 : 1.0)).toFixed(1);
    this.pourSpeedLbl.textContent = s.phase === 'pouring'
      ? `${Math.round(s.pourProgress * 100)}%`
      : `${effRate}× FLOW`;
  }
}
