import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { STAGES } from './levels';
import { initAudioAssets, isMuted, toggleMute, unlockAndStartBgm } from './sfx';
import type { StageConfig, WorkshopPublicState } from './types';
import { WorkshopScene } from './WorkshopScene';

const STORAGE_KEY = 'pi-wheel-workshop:progress';

interface SavedProgress {
  completedStages: number;
  bestScore: number;
}

async function bootstrap(): Promise<void> {
  // Wait for offline fonts so Canvas/DOM typography renders crisply
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback gracefully if font check rejects
    }
  }

  void initAudioAssets();

  const saved = await loadState<SavedProgress>(STORAGE_KEY, {
    completedStages: 0,
    bestScore: 0,
  });

  // DOM Elements
  const titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  const hudLayer = document.getElementById('hud-layer') as HTMLDivElement;
  const hudStagePill = document.getElementById('hud-stage-pill') as HTMLSpanElement;
  const hudStageTitle = document.getElementById('hud-stage-title') as HTMLSpanElement;
  const statR = document.getElementById('stat-r') as HTMLSpanElement;
  const statD = document.getElementById('stat-d') as HTMLSpanElement;
  const hudPrompt = document.getElementById('hud-prompt') as HTMLDivElement;
  const btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  const hintBox = document.getElementById('hint-box') as HTMLDivElement;
  const hintText = document.getElementById('hint-text') as HTMLDivElement;
  const feedbackToast = document.getElementById('feedback-toast') as HTMLDivElement;
  const controlDock = document.getElementById('control-dock') as HTMLDivElement;
  const steamBlurOverlay = document.getElementById('steam-blur-overlay') as HTMLDivElement;
  const completeOverlay = document.getElementById('complete-overlay') as HTMLDivElement;
  const completeHeading = document.getElementById('complete-heading') as HTMLHeadingElement;
  const completeBody = document.getElementById('complete-body') as HTMLParagraphElement;
  const completeFormula = document.getElementById('complete-formula') as HTMLDivElement;
  const btnNextStage = document.getElementById('btn-next-stage') as HTMLButtonElement;

  let toastTimer: number | null = null;
  let lastDockSignature = '';

  const showToast = (msg: string, tone: 'info' | 'error' | 'success'): void => {
    feedbackToast.textContent = msg;
    feedbackToast.className = `show ${tone}`;
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(() => {
      feedbackToast.classList.remove('show');
    }, 3400);
  };

  const syncMuteLabel = (): void => {
    btnMute.textContent = isMuted() ? 'SFX Off' : 'SFX On';
  };
  syncMuteLabel();

  const scene = new WorkshopScene();

  const updateDock = (state: WorkshopPublicState): void => {
    const stage = STAGES[state.stageIndex] ?? STAGES[0];
    const sig = `${stage.id}|${state.phase}|${state.measureMode}|${state.activeWheel}|${state.wedgeCount}`;

    if (sig !== lastDockSignature) {
      lastDockSignature = sig;
      controlDock.innerHTML = '';

      // 1. Calibration phase (r / d toggle + caliper slider + Calibrate button)
      if (state.phase === 'calibrate') {
        if (stage.kind === 'dual_gear') {
          const wheelGroup = document.createElement('div');
          wheelGroup.className = 'mode-group';

          const btnA = document.createElement('button');
          btnA.className = `btn-brass ${state.activeWheel === 1 ? 'active-r' : ''}`;
          btnA.textContent = 'Wheel A';
          btnA.onclick = () => scene.selectActiveWheel(1);

          const btnB = document.createElement('button');
          btnB.className = `btn-brass ${state.activeWheel === 2 ? 'active-mode' : ''}`;
          btnB.textContent = 'Wheel B';
          btnB.onclick = () => scene.selectActiveWheel(2);

          wheelGroup.append(btnA, btnB);
          controlDock.append(wheelGroup);
        }

        const modeGroup = document.createElement('div');
        modeGroup.className = 'mode-group';

        const btnR = document.createElement('button');
        btnR.className = `btn-brass ${state.measureMode === 'r' ? 'active-r' : ''}`;
        btnR.textContent = 'Radius (r)';
        btnR.onclick = () => scene.setMeasureMode('r');

        const btnD = document.createElement('button');
        btnD.className = `btn-brass ${state.measureMode === 'd' ? 'active-mode' : ''}`;
        btnD.textContent = 'Diameter (d)';
        btnD.onclick = () => scene.setMeasureMode('d');

        modeGroup.append(btnR, btnD);
        controlDock.append(modeGroup);

        const sliderGroup = document.createElement('div');
        sliderGroup.className = 'slider-group';

        const lbl = document.createElement('label');
        lbl.id = 'caliper-val-lbl';
        lbl.textContent = `${state.measureMode} = ${state.inputValue} ${stage.unit}`;

        const minusBtn = document.createElement('button');
        minusBtn.className = 'btn-brass';
        minusBtn.textContent = '−';
        minusBtn.style.padding = '4px 10px';
        minusBtn.onclick = () => scene.setInputValue(scene.getPublicState().inputValue - 1);

        const slider = document.createElement('input');
        slider.id = 'caliper-slider';
        slider.type = 'range';
        slider.min = String(stage.sliderMin);
        slider.max = String(stage.sliderMax);
        slider.step = '1';
        slider.value = String(state.inputValue);
        slider.oninput = () => scene.setInputValue(Number(slider.value));

        const plusBtn = document.createElement('button');
        plusBtn.className = 'btn-brass';
        plusBtn.textContent = '+';
        plusBtn.style.padding = '4px 10px';
        plusBtn.onclick = () => scene.setInputValue(scene.getPublicState().inputValue + 1);

        sliderGroup.append(lbl, minusBtn, slider, plusBtn);
        controlDock.append(sliderGroup);

        const goBtn = document.createElement('button');
        goBtn.className = 'btn-brass primary';
        goBtn.textContent =
          stage.kind === 'dual_gear' ? 'Lock Both Hubs' : 'Calibrate Hub';
        goBtn.onclick = () => scene.verifyCalibration();
        controlDock.append(goBtn);
      } else if (state.phase === 'roll') {
        const rollBtn = document.createElement('button');
        rollBtn.className = 'btn-brass primary';
        rollBtn.textContent = 'Roll Wheel Along Track';
        rollBtn.onclick = () => scene.triggerAutoRoll();
        controlDock.append(rollBtn);
      } else if (state.phase === 'slice') {
        const sliceBtn = document.createElement('button');
        sliceBtn.className = 'btn-brass primary';
        sliceBtn.textContent =
          stage.kind === 'wedge_area'
            ? `Slice Wedges (${state.wedgeCount} → ${state.wedgeCount * 2})`
            : 'Cut Semicircle';
        sliceBtn.onclick = () =>
          stage.kind === 'wedge_area'
            ? scene.advanceWedgeSlice()
            : scene.triggerSemicircleCut();
        controlDock.append(sliceBtn);
      } else if (state.phase === 'unfold') {
        const unfoldBtn = document.createElement('button');
        unfoldBtn.className = 'btn-brass primary';
        unfoldBtn.textContent = 'Unfold into πr × r Rectangle';
        unfoldBtn.onclick = () => scene.triggerUnfold();
        controlDock.append(unfoldBtn);
      } else if (state.phase === 'snap') {
        const snapBtn = document.createElement('button');
        snapBtn.className = 'btn-brass primary';
        snapBtn.textContent = 'Snap Arch Tile';
        snapBtn.onclick = () => scene.triggerArchSnap();
        controlDock.append(snapBtn);
      } else if (state.phase === 'crank') {
        const crankBtn = document.createElement('button');
        crankBtn.className = 'btn-brass primary';
        crankBtn.textContent = 'Run Gear Belt (2:1)';
        crankBtn.onclick = () => scene.triggerAutoCrank();
        controlDock.append(crankBtn);
      } else if (state.phase === 'answer' || state.phase === 'answer2') {
        const qText = state.phase === 'answer2' ? stage.question2 : stage.question1;
        const choices = state.phase === 'answer2' ? stage.choices2 : stage.choices1;
        const wrap = document.createElement('div');
        wrap.className = 'choice-group';

        if (qText) {
          const ql = document.createElement('span');
          ql.className = 'choice-label';
          ql.textContent = qText;
          wrap.append(ql);
        }

        (choices ?? []).forEach((ch, idx) => {
          const b = document.createElement('button');
          b.className = 'btn-brass primary';
          b.textContent = ch.label;
          b.onclick = () => scene.submitChoice(idx);
          wrap.append(b);
        });
        controlDock.append(wrap);
      }
    } else if (state.phase === 'calibrate') {
      // Update slider value & label cleanly without rebuilding DOM
      const lbl = document.getElementById('caliper-val-lbl');
      const slider = document.getElementById('caliper-slider') as HTMLInputElement | null;
      if (lbl) lbl.textContent = `${state.measureMode} = ${state.inputValue} ${stage.unit}`;
      if (slider && slider.value !== String(state.inputValue)) {
        slider.value = String(state.inputValue);
      }
    }
  };

  const syncHud = (state: WorkshopPublicState): void => {
    const stage = STAGES[state.stageIndex] ?? STAGES[0];
    if (state.screen === 'playing') {
      titleOverlay.classList.add('hidden');
      hudLayer.classList.remove('hidden');
    } else if (state.screen === 'title') {
      titleOverlay.classList.remove('hidden');
      hudLayer.classList.add('hidden');
    }

    hudStagePill.textContent = `${stage.id} / ${STAGES.length}`;
    hudStageTitle.textContent = stage.shortTitle;
    statR.textContent = `r = ${state.currentR} ${stage.unit}`;
    statD.textContent = `d = ${state.currentD} ${stage.unit}`;
    hudPrompt.innerHTML = stage.prompt;
    hintText.textContent = stage.hint;

    updateDock(state);

    if (window.game) {
      window.game.state = state;
    }
  };

  scene.setCallbacks({
    onReady: () => {
      btnStart.disabled = false;
    },
    onStateChange: syncHud,
    onToast: showToast,
    onSteamBlur: (active) => {
      steamBlurOverlay.classList.toggle('active', active);
    },
    onStageComplete: (stage: StageConfig, isFinal: boolean) => {
      hintBox.classList.remove('open');
      completeHeading.textContent = isFinal
        ? 'Master Pi-Wheel Inventor!'
        : `Blueprint ${stage.id} Verified!`;
      completeBody.textContent = stage.successNote;
      completeFormula.textContent = stage.summaryFormula;
      btnNextStage.textContent = isFinal ? 'Play Workshop Again' : 'Next Blueprint →';
      completeOverlay.classList.remove('hidden');

      const st = scene.getPublicState();
      void saveState<SavedProgress>(STORAGE_KEY, {
        completedStages: Math.max(saved.completedStages, st.completedStages),
        bestScore: Math.max(saved.bestScore, st.score),
      });
    },
  });

  // UI Button Listeners
  const handleStart = (): void => {
    if (btnStart.disabled) return;
    unlockAndStartBgm();
    completeOverlay.classList.add('hidden');
    hintBox.classList.remove('open');
    scene.startGame();
  };

  btnStart.addEventListener('click', handleStart);
  titleOverlay.addEventListener('pointerdown', (e) => {
    if (e.target === titleOverlay) {
      handleStart();
    }
  });

  btnNextStage.addEventListener('click', () => {
    unlockAndStartBgm();
    completeOverlay.classList.add('hidden');
    hintBox.classList.remove('open');
    scene.nextStage();
  });

  btnHint.addEventListener('click', () => {
    unlockAndStartBgm();
    hintBox.classList.toggle('open');
  });

  btnMute.addEventListener('click', () => {
    unlockAndStartBgm();
    toggleMute();
    syncMuteLabel();
  });

  // Keyboard shortcuts (Enter/Space to start or advance, Left/Right to nudge caliper)
  window.addEventListener('keydown', (e) => {
    const st = scene.getPublicState();
    if (st.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      handleStart();
      return;
    }
    if (!completeOverlay.classList.contains('hidden') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      btnNextStage.click();
      return;
    }
    if (st.screen === 'playing' && st.phase === 'calibrate') {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        scene.setInputValue(st.inputValue + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        scene.setInputValue(st.inputValue - 1);
      } else if (e.key === 'Enter') {
        scene.verifyCalibration();
      }
    }
  });

  // Boot Phaser 4 Game
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#141c21',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Expose deterministic window.game handle
  window.game = {
    state: scene.getPublicState(),
    sim(seconds: number): void {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause(): void {
      game.scene.pause('WorkshopScene');
    },
    resume(): void {
      game.scene.resume('WorkshopScene');
    },
    startGame(): void {
      handleStart();
    },
    goToStage(index: number): void {
      unlockAndStartBgm();
      completeOverlay.classList.add('hidden');
      hintBox.classList.remove('open');
      if (scene.getPublicState().screen !== 'playing') {
        scene.startGame();
      }
      scene.loadStage(index, true);
    },
  };
}

void bootstrap();
