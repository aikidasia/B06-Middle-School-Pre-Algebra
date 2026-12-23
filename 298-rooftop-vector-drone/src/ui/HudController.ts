import type { RadarScene } from '../scenes/RadarScene';
import type { GameAudio } from '../audio';
import type { DroneUpgrades, FlightResult, GameStateSnapshot, MissionDef } from '../types';
import { MISSIONS } from '../missions';

export class HudController {
  private readonly scene: RadarScene;
  private readonly audio: GameAudio;

  // Overlay containers
  private readonly titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private readonly hudRoot = document.getElementById('hud-root') as HTMLElement;
  private readonly victoryOverlay = document.getElementById('victory-overlay') as HTMLElement;

  // Top bar elements
  private readonly missionBadge = document.getElementById('hud-mission-code') as HTMLElement;
  private readonly missionTitle = document.getElementById('hud-mission-title') as HTMLElement;
  private readonly scoreVal = document.getElementById('hud-score') as HTMLElement;
  private readonly streakVal = document.getElementById('hud-streak') as HTMLElement;
  private readonly batteryCapVal = document.getElementById('hud-battery-cap') as HTMLElement;
  private readonly muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

  // Flight computer panel elements
  private readonly coordAText = document.getElementById('coord-a') as HTMLElement;
  private readonly coordBText = document.getElementById('coord-b') as HTMLElement;
  private readonly missionBriefText = document.getElementById('mission-brief') as HTMLElement;
  private readonly gridPromptText = document.getElementById('grid-prompt') as HTMLElement;
  private readonly btnSnapLegs = document.getElementById('btn-snap-legs') as HTMLButtonElement;

  private readonly inputDx = document.getElementById('input-dx') as HTMLInputElement;
  private readonly inputDy = document.getElementById('input-dy') as HTMLInputElement;
  private readonly legsStatus = document.getElementById('legs-status') as HTMLElement;

  private readonly formulaLine = document.getElementById('formula-line') as HTMLElement;
  private readonly hintOutput = document.getElementById('hint-output') as HTMLElement;
  private readonly btnHint = document.getElementById('btn-hint') as HTMLButtonElement;

  private readonly inputCharge = document.getElementById('input-charge') as HTMLInputElement;
  private readonly btnLaunch = document.getElementById('btn-launch') as HTMLButtonElement;
  private readonly btnNext = document.getElementById('btn-next') as HTMLButtonElement;
  private readonly feedbackBox = document.getElementById('feedback-box') as HTMLElement;
  private readonly upgradeBadges = document.getElementById('upgrade-badges') as HTMLElement;

  // Title & Victory controls
  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;
  private readonly btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
  private readonly victoryScore = document.getElementById('victory-score') as HTMLElement;
  private readonly victoryExact = document.getElementById('victory-exact') as HTMLElement;

  private currentSnap: GameStateSnapshot | null = null;
  private currentMission: MissionDef = MISSIONS[0];
  private hintLevel = 0;

  constructor(scene: RadarScene, audio: GameAudio) {
    this.scene = scene;
    this.audio = audio;

    this.bindDomEvents();
    this.bindSceneEvents();
    this.updatePointerCopy();
  }

  private updatePointerCopy(): void {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    this.gridPromptText.textContent = isTouch
      ? 'Tap a pulsing corner on the grid or enter |dx| & |dy|'
      : 'Click a pulsing corner on the grid or enter |dx| & |dy|';
  }

  private bindDomEvents(): void {
    const startAction = () => {
      this.scene.startGame();
    };

    this.btnStart.addEventListener('click', startAction);

    this.muteBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
      this.muteBtn.setAttribute('aria-pressed', String(muted));
    });

    this.btnSnapLegs.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.scene.snapLegs();
    });

    // Stepper buttons for dx, dy, and charge
    document.querySelectorAll<HTMLButtonElement>('[data-step-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        const targetId = btn.dataset.stepTarget!;
        const delta = parseFloat(btn.dataset.stepDelta || '1');
        const input = document.getElementById(targetId) as HTMLInputElement | null;
        if (!input) return;
        const curr = parseFloat(input.value) || 0;
        const next = Math.max(0, Math.round((curr + delta) * 10) / 10);
        input.value = targetId === 'input-charge' ? next.toFixed(1) : String(Math.round(next));
        input.dispatchEvent(new Event('input'));
      });
    });

    const onLegInput = () => {
      if (!this.currentSnap) return;
      const enteredDx = Math.round(Math.abs(parseFloat(this.inputDx.value) || 0));
      const enteredDy = Math.round(Math.abs(parseFloat(this.inputDy.value) || 0));
      this.updateFormulaPreview(enteredDx, enteredDy);

      if (enteredDx === this.currentSnap.dx && enteredDy === this.currentSnap.dy && !this.currentSnap.legsPlaced) {
        this.scene.snapLegs();
      }
    };

    this.inputDx.addEventListener('input', onLegInput);
    this.inputDy.addEventListener('input', onLegInput);

    this.inputCharge.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleLaunchClick();
      }
    });

    this.btnHint.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.showNextHint();
    });

    this.btnLaunch.addEventListener('click', () => {
      this.handleLaunchClick();
    });

    this.btnNext.addEventListener('click', () => {
      this.scene.advanceMission();
    });

    this.btnEndless.addEventListener('click', () => {
      this.victoryOverlay.classList.add('hidden');
      this.scene.startEndlessMode();
    });

    this.btnReplay.addEventListener('click', () => {
      this.victoryOverlay.classList.add('hidden');
      this.scene.startGame();
    });
  }

  private bindSceneEvents(): void {
    this.scene.bus.on('stateChanged', (snap, mission, upgrades) => {
      const missionChanged = this.currentMission.id !== mission.id || this.currentMission.code !== mission.code;
      this.currentSnap = snap;
      this.currentMission = mission;

      this.titleOverlay.classList.toggle('hidden', snap.screen !== 'title');
      this.hudRoot.classList.toggle('hidden', snap.screen !== 'playing');
      this.victoryOverlay.classList.toggle('hidden', snap.screen !== 'gameover');

      // Top bar
      this.missionBadge.textContent = `${mission.code} • ${mission.difficulty}`;
      this.missionTitle.textContent = mission.title;
      this.scoreVal.textContent = String(snap.score);
      this.streakVal.textContent = `${snap.streak}x`;
      this.batteryCapVal.textContent = `${snap.maxBattery} km`;

      // Mission coordinates
      this.coordAText.textContent = `(${mission.start.x}, ${mission.start.y})`;
      this.coordBText.textContent = `(${mission.target.x}, ${mission.target.y})`;
      this.missionBriefText.textContent = mission.brief;

      if (missionChanged) {
        this.inputDx.value = '';
        this.inputDy.value = '';
        this.inputCharge.value = '';
        this.hintLevel = 0;
        this.hintOutput.textContent = '';
        this.hintOutput.classList.add('hidden');
        this.feedbackBox.classList.add('hidden');
        this.feedbackBox.className = 'feedback-box hidden';
        this.updateFormulaPreview(null, null);
      }

      // Legs status
      if (snap.legsPlaced) {
        this.legsStatus.textContent = `LOCKED: dx=${snap.dx}, dy=${snap.dy}`;
        this.legsStatus.className = 'status-pill ok';
        this.btnSnapLegs.textContent = 'FLIP TRIANGLE';
      } else {
        this.legsStatus.textContent = 'DROP LEGS';
        this.legsStatus.className = 'status-pill pending';
        this.btnSnapLegs.textContent = 'PLOT LEGS';
      }

      // Button states based on phase
      const busy = snap.phase === 'scanning' || snap.phase === 'flying';
      const docked = snap.phase === 'docked';

      this.btnLaunch.disabled = busy || docked;
      this.btnLaunch.classList.toggle('hidden', docked);
      this.btnNext.classList.toggle('hidden', !docked);
      this.btnNext.textContent =
        snap.missionIndex === MISSIONS.length - 1 ? 'COMPLETE SHIFT' : 'NEXT MISSION →';

      if (snap.phase === 'hovering') {
        this.btnLaunch.textContent = 'RELAUNCH DRONE';
      } else if (busy) {
        this.btnLaunch.textContent = 'IN FLIGHT...';
      } else {
        this.btnLaunch.textContent = 'LAUNCH DRONE';
      }

      this.renderUpgrades(upgrades);
    });

    this.scene.bus.on('legsSnapped', (dx, dy) => {
      this.inputDx.value = String(dx);
      this.inputDy.value = String(dy);
      this.updateFormulaPreview(dx, dy);
    });

    this.scene.bus.on('flightCompleted', (res, mission) => {
      this.showFlightFeedback(res, mission);
    });

    this.scene.bus.on('campaignComplete', (score, exactVectors) => {
      this.victoryScore.textContent = String(score);
      this.victoryExact.textContent = `${exactVectors} / ${MISSIONS.length}`;
    });
  }

  private updateFormulaPreview(dx: number | null, dy: number | null): void {
    if (dx !== null && dy !== null && dx > 0 && dy > 0) {
      this.formulaLine.innerHTML = `d = &radic;(<span class="c-cyan">${dx}</span>&sup2; + <span class="c-amber">${dy}</span>&sup2;)`;
    } else {
      this.formulaLine.innerHTML = `d = &radic;(<span class="c-cyan">dx</span>&sup2; + <span class="c-amber">dy</span>&sup2;)`;
    }
  }

  private showNextHint(): void {
    if (!this.currentSnap) return;
    this.scene.markHintUsed();
    const { start, target, dx, dy } = this.currentSnap;
    const sumSq = dx * dx + dy * dy;
    this.hintLevel = Math.min(2, this.hintLevel + 1);

    if (this.hintLevel === 1) {
      this.hintOutput.textContent = `dx = |${target.x} − (${start.x})| = ${dx},  dy = |${target.y} − (${start.y})| = ${dy}`;
    } else {
      this.hintOutput.textContent = `d = √(${dx}² + ${dy}²) = √(${dx * dx} + ${dy * dy}) = √${sumSq}`;
    }
    this.hintOutput.classList.remove('hidden');
  }

  private handleLaunchClick(): void {
    if (!this.currentSnap) return;
    const raw = parseFloat(this.inputCharge.value);
    if (!Number.isFinite(raw) || raw <= 0) {
      this.feedbackBox.textContent = 'Enter a positive battery charge (km) before launching.';
      this.feedbackBox.className = 'feedback-box warn';
      this.inputCharge.focus();
      return;
    }

    if (raw > this.currentSnap.maxBattery) {
      this.feedbackBox.textContent = `Exceeds max battery capacity (${this.currentSnap.maxBattery} km). Recheck √(dx² + dy²).`;
      this.feedbackBox.className = 'feedback-box warn';
      return;
    }

    this.feedbackBox.className = 'feedback-box hidden';
    if (this.currentSnap.phase === 'hovering') {
      this.scene.resetToPlanning();
    }
    this.scene.launchDrone(raw);
  }

  private showFlightFeedback(res: FlightResult, mission: MissionDef): void {
    const trueStr = mission.isExactInteger ? String(Math.round(res.trueDistance)) : res.trueDistance.toFixed(1);
    if (res.success) {
      let msg = res.exact
        ? `EXACT VECTOR! d = ${trueStr} km (+${res.pointsEarned} pts)`
        : `DOCKED! True d = ${trueStr} km (overcharged by ${(res.allocatedCharge - res.trueDistance).toFixed(1)} km, +${res.pointsEarned} pts)`;
      if (res.upgradeUnlocked) {
        msg += ` • UPGRADE: ${res.upgradeUnlocked}!`;
      }
      this.feedbackBox.textContent = msg;
      this.feedbackBox.className = 'feedback-box success';
    } else {
      this.feedbackBox.textContent = `SAFE HOVER at ${res.allocatedCharge.toFixed(1)} km — short by ${res.shortfall.toFixed(1)} km. Adjust charge & relaunch!`;
      this.feedbackBox.className = 'feedback-box warn';
    }
  }

  private renderUpgrades(u: DroneUpgrades): void {
    const items = [
      { label: `CELL Mk${u.batteryTier + 1}`, active: u.batteryTier > 0 },
      { label: `ROTOR Mk${u.rotorTier + 1}`, active: u.rotorTier > 0 },
      { label: `RADAR Mk${u.radarTier + 1}`, active: u.radarTier > 0 },
    ];
    this.upgradeBadges.innerHTML = items
      .map((it) => `<span class="upg-chip ${it.active ? 'active' : ''}">${it.label}</span>`)
      .join('');
  }
}
