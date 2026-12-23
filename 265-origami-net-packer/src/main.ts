import * as THREE from 'three';
import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LEVELS, buildAreaChoices } from './levels';
import { StudioScene } from './studioScene';
import { ScrapPackerController } from './scrapPacker';
import type { FaceSpec, GameScreen, GameStateSnapshot, LevelConfig, OrderPhase, SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 0,
  completedLevels: [],
  starsByLevel: {},
  highScore: 0,
};

const SAVE_KEY = 'origami_net_packer_v1';

// DOM Elements
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudLayer = document.getElementById('hud-layer') as HTMLElement;
const titleOverlay = document.getElementById('title-overlay') as HTMLElement;
const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
const hudOrderTag = document.getElementById('hud-order-tag') as HTMLElement;
const hudOrderTitle = document.getElementById('hud-order-title') as HTMLElement;
const hudOrderSub = document.getElementById('hud-order-sub') as HTMLElement;
const hudScore = document.getElementById('hud-score') as HTMLElement;
const hudTip = document.getElementById('hud-tip') as HTMLElement;
const slipProgress = document.getElementById('slip-progress') as HTMLElement;
const faceListEl = document.getElementById('face-list') as HTMLElement;
const measuredSumText = document.getElementById('measured-sum-text') as HTMLElement;
const orderAreaVal = document.getElementById('order-area-val') as HTMLElement;
const btnUseSum = document.getElementById('btn-use-sum') as HTMLButtonElement;
const btnSubmitOrder = document.getElementById('btn-submit-order') as HTMLButtonElement;
const btnFoldToggle = document.getElementById('btn-fold-toggle') as HTMLButtonElement;
const foldSlider = document.getElementById('fold-slider') as HTMLInputElement;
const btnCamIso = document.getElementById('btn-cam-iso') as HTMLButtonElement;
const btnCamTop = document.getElementById('btn-cam-top') as HTMLButtonElement;
const btnCamBack = document.getElementById('btn-cam-back') as HTMLButtonElement;
const btnOrders = document.getElementById('btn-orders') as HTMLButtonElement;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

const hoverTooltip = document.getElementById('hover-tooltip') as HTMLElement;
const measurePopover = document.getElementById('measure-popover') as HTMLElement;
const popFaceName = document.getElementById('pop-face-name') as HTMLElement;
const popFormula = document.getElementById('pop-formula') as HTMLElement;
const popChoices = document.getElementById('pop-choices') as HTMLElement;
const popFeedback = document.getElementById('pop-feedback') as HTMLElement;
const popClose = document.getElementById('pop-close') as HTMLButtonElement;

const scrapModal = document.getElementById('scrap-modal') as HTMLElement;
const scrapGridEl = document.getElementById('scrap-grid') as HTMLElement;
const scrapTrayEl = document.getElementById('scrap-tray') as HTMLElement;
const scrapStatusEl = document.getElementById('scrap-status') as HTMLElement;
const btnScrapRotate = document.getElementById('btn-scrap-rotate') as HTMLButtonElement;
const btnScrapClear = document.getElementById('btn-scrap-clear') as HTMLButtonElement;
const btnScrapClose = document.getElementById('btn-scrap-close') as HTMLButtonElement;

const resultBanner = document.getElementById('result-banner') as HTMLElement;
const resultStamp = document.getElementById('result-stamp') as HTMLElement;
const resultMsg = document.getElementById('result-msg') as HTMLElement;
const btnResultPrimary = document.getElementById('btn-result-primary') as HTMLButtonElement;
const btnResultSecondary = document.getElementById('btn-result-secondary') as HTMLButtonElement;

const levelsModal = document.getElementById('levels-modal') as HTMLElement;
const levelsGrid = document.getElementById('levels-grid') as HTMLElement;
const btnLevelsClose = document.getElementById('btn-levels-close') as HTMLButtonElement;

// Audio setup via @pillowfort/web-kit/audio
const audio = createAudio({
  bgmVolume: 0.32,
  sfxVolume: 0.72,
  muteStorageKey: 'origami_net_packer_muted',
});

let audioUnlocked = false;
function ensureAudioUnlocked(): void {
  if (audioUnlocked) return;
  audioUnlocked = true;
  audio.unlock();
  audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
  refreshMuteButton();
}

function refreshMuteButton(): void {
  btnMute.textContent = audio.isMuted() ? 'Sound: OFF' : 'Sound: ON';
}

// Runtime state
let saveData: SaveData = structuredClone(DEFAULT_SAVE);
let screen: GameScreen = 'title';
let phase: OrderPhase = 'unfold_measure';
let levelIndex = 0;
let score = 0;
let lives = 3;
let paused = false;
let orderedArea = 0;
let activePopoverFace: FaceSpec | null = null;
const measuredFaceIds = new Set<string>();
const missedFaceIds = new Set<string>();
let titleDemoTime = 0;

function currentLevel(): LevelConfig {
  return LEVELS[levelIndex] ?? LEVELS[0];
}

function getMeasuredSum(): number {
  let sum = 0;
  for (const f of currentLevel().faces) {
    if (measuredFaceIds.has(f.id)) sum += f.area;
  }
  return sum;
}

// 3D Studio Scene
const studio = new StudioScene(canvas, {
  onFaceHover(face, sx, sy) {
    if (!face || screen !== 'playing' || measurePopover.classList.contains('open') || scrapModal.classList.contains('open')) {
      hoverTooltip.style.display = 'none';
      return;
    }
    const isMeasured = measuredFaceIds.has(face.id);
    const dimLabel = face.shape === 'triangle'
      ? `b=${face.dimA} cm, h=${face.dimB} cm`
      : `${face.dimA} × ${face.dimB} cm`;
    hoverTooltip.textContent = isMeasured
      ? `${face.label}: ${face.area} cm² ✓`
      : `${face.label} (${dimLabel}) — Tap to measure`;
    hoverTooltip.style.left = `${sx}px`;
    hoverTooltip.style.top = `${sy}px`;
    hoverTooltip.style.display = 'block';
  },
  onFaceClick(face) {
    if (screen !== 'playing' || scrapModal.classList.contains('open')) return;
    ensureAudioUnlocked();
    audio.playSfx('click');
    openMeasurePopover(face);
  },
});

// Scrap Paper Budget Controller
const scrapPacker = new ScrapPackerController(
  scrapGridEl,
  scrapTrayEl,
  scrapStatusEl,
  btnScrapRotate,
  btnScrapClear,
  {
    onSnap: () => audio.playSfx('snap'),
    onInvalid: () => audio.playSfx('oops'),
    onChange: () => syncGameHandleState(),
    onComplete: () => {
      scrapModal.classList.remove('open');
      completeOrderSuccess();
    },
  }
);

function buildStateSnapshot(): GameStateSnapshot {
  const lvl = currentLevel();
  const scrapProg = scrapPacker.getProgress();
  return {
    screen,
    score,
    lives,
    levelIndex,
    levelTitle: lvl.title,
    phase,
    foldAmount: Math.round(studio.getFoldCurrent() * 100) / 100,
    measuredFaceIds: [...measuredFaceIds],
    totalFaces: lvl.faces.length,
    measuredSum: getMeasuredSum(),
    orderedArea,
    targetArea: lvl.totalSurfaceArea,
    scrapPackedCount: scrapProg.packed,
    scrapTotalCount: scrapProg.total,
    player: { x: 0, y: 0, z: 0 },
  };
}

function syncGameHandleState(): void {
  if (window.game) {
    window.game.state = buildStateSnapshot();
  }
}

function refreshOrderSlip(): void {
  const lvl = currentLevel();
  hudOrderTag.textContent = lvl.orderNumber;
  hudOrderTitle.textContent = lvl.title;
  hudOrderSub.textContent = `${lvl.solidLabel} · ${lvl.wrapName}`;
  hudScore.textContent = `Score: ${score}`;
  hudTip.textContent = lvl.tip;

  slipProgress.textContent = `${measuredFaceIds.size} / ${lvl.faces.length} faces`;
  const sum = getMeasuredSum();
  measuredSumText.textContent = `${sum} cm²`;
  orderAreaVal.textContent = `${orderedArea} cm²`;
  btnUseSum.textContent = `Use Measured Sum (${sum} cm²)`;
  btnSubmitOrder.textContent = lvl.scrapBudget ? 'Order & Pack Sheet!' : 'Order & Fold!';

  faceListEl.innerHTML = '';
  for (const face of lvl.faces) {
    const isMeasured = measuredFaceIds.has(face.id);
    const isMissed = missedFaceIds.has(face.id);
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `face-row${isMeasured ? ' measured' : ''}${isMissed ? ' missed' : ''}`;
    const dimShort = face.shape === 'triangle' ? `b=${face.dimA}, h=${face.dimB}` : `${face.dimA}×${face.dimB}`;
    row.innerHTML = `
      <span class="face-row-name">${face.label}</span>
      <span class="face-row-val">${isMeasured ? `${face.area} cm² ✓` : dimShort}</span>
    `;
    row.addEventListener('click', () => {
      ensureAudioUnlocked();
      audio.playSfx('click');
      openMeasurePopover(face);
    });
    faceListEl.appendChild(row);
  }

  syncGameHandleState();
}

function setFoldUI(t: number, playSfx = false, immediate = false): void {
  const prev = studio.getFoldCurrent();
  studio.setFoldTarget(t, immediate);
  foldSlider.value = String(Math.round(t * 100));
  btnFoldToggle.textContent = t > 0.5 ? 'Unfold Net' : 'Fold 3D Box';
  if (playSfx && Math.abs(t - prev) > 0.08) {
    audio.playSfx(t < prev ? 'unfold' : 'fold');
  }
  syncGameHandleState();
}

function loadLevel(idx: number): void {
  levelIndex = Math.max(0, Math.min(LEVELS.length - 1, idx));
  const lvl = currentLevel();
  phase = 'unfold_measure';
  measuredFaceIds.clear();
  missedFaceIds.clear();
  orderedArea = 0;
  closeMeasurePopover();
  scrapModal.classList.remove('open');
  resultBanner.classList.remove('open', 'warn');

  studio.loadLevel(lvl);
  // Start closed on Level 1 title, or gently unfold to 0.0 when entering a level during gameplay!
  if (screen === 'playing') {
    setFoldUI(0, true, false);
  } else {
    setFoldUI(1, false, true);
  }
  refreshOrderSlip();
  renderLevelsModal();
}

function openMeasurePopover(face: FaceSpec): void {
  activePopoverFace = face;
  hoverTooltip.style.display = 'none';
  popFaceName.textContent = face.label;
  popFeedback.textContent = '';

  const formulaLabel = face.shape === 'triangle'
    ? 'Triangle Area = ½ × base × height'
    : 'Rectangle Area = length × width';
  const expr = face.shape === 'triangle'
    ? `½ × ${face.dimA} cm × ${face.dimB} cm = ? cm²`
    : `${face.dimA} cm × ${face.dimB} cm = ? cm²`;
  popFormula.innerHTML = `<small>${formulaLabel}</small>${expr}`;

  const choices = buildAreaChoices(face.area, face.shape, face.dimA, face.dimB);
  popChoices.innerHTML = '';
  for (const val of choices) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.textContent = `${val} cm²`;
    btn.addEventListener('click', () => {
      if (val === face.area) {
        markFaceMeasured(face.id);
        closeMeasurePopover();
      } else {
        btn.classList.add('wrong');
        audio.playSfx('oops');
        popFeedback.textContent = face.shape === 'triangle'
          ? `Not quite! Remember to multiply by ½: ½ × ${face.dimA} × ${face.dimB}.`
          : `Not quite! Multiply the two side lengths: ${face.dimA} × ${face.dimB}.`;
      }
    });
    popChoices.appendChild(btn);
  }

  measurePopover.classList.add('open');
}

function closeMeasurePopover(): void {
  activePopoverFace = null;
  measurePopover.classList.remove('open');
}

function markFaceMeasured(faceId: string): void {
  const wasNew = !measuredFaceIds.has(faceId);
  measuredFaceIds.add(faceId);
  missedFaceIds.delete(faceId);
  studio.setFaceMeasured(faceId, true);
  if (wasNew) {
    audio.playSfx('measure');
    // Keep orderedArea helpful if player hasn't manually edited it yet or just increment smoothly
    orderedArea = getMeasuredSum();
  }
  refreshOrderSlip();
}

function completeOrderSuccess(): void {
  const lvl = currentLevel();
  phase = 'folding_result';
  missedFaceIds.clear();
  setFoldUI(1, false);
  studio.triggerCelebrate();
  audio.playSfx('success');

  const bonus = lvl.scrapBudget ? 150 : 100;
  score += bonus;

  // Persist progression
  if (!saveData.completedLevels.includes(lvl.id)) {
    saveData.completedLevels.push(lvl.id);
  }
  saveData.starsByLevel[lvl.id] = 3;
  saveData.unlockedLevel = Math.max(saveData.unlockedLevel, Math.min(LEVELS.length - 1, levelIndex + 1));
  saveData.highScore = Math.max(saveData.highScore, score);
  void saveState(SAVE_KEY, saveData);

  refreshOrderSlip();

  const isLast = levelIndex >= LEVELS.length - 1;
  resultBanner.classList.remove('warn');
  resultStamp.textContent = 'Zero-Waste Success!';
  resultMsg.textContent = isLast
    ? `Master Packaging Designer! Every face of the ${lvl.title} is wrapped with exact ${lvl.totalSurfaceArea} cm² and 0 waste!`
    : `Exact ${lvl.totalSurfaceArea} cm² wrapping sheet! Zero scraps wasted and a satin bow on top (+${bonus} pts).`;
  btnResultPrimary.textContent = isLast ? 'Play Again from Order #01' : 'Next Order →';
  btnResultPrimary.onclick = () => {
    ensureAudioUnlocked();
    audio.playSfx('click');
    resultBanner.classList.remove('open');
    loadLevel(isLast ? 0 : levelIndex + 1);
  };
  btnResultSecondary.textContent = 'Inspect 3D';
  btnResultSecondary.onclick = () => {
    audio.playSfx('click');
    resultBanner.classList.remove('open');
  };
  resultBanner.classList.add('open');
  syncGameHandleState();
}

function submitOrder(explicitArea?: number): void {
  if (typeof explicitArea === 'number' && Number.isFinite(explicitArea)) {
    orderedArea = Math.max(0, Math.round(explicitArea));
  }
  const lvl = currentLevel();
  closeMeasurePopover();
  audio.playSfx('order');

  const missed = lvl.faces.filter((f) => !measuredFaceIds.has(f.id));
  if (missed.length > 0) {
    // Fold closed and reveal the bare kraft cardboard on the missed face(s)!
    phase = 'folding_result';
    missedFaceIds.clear();
    for (const m of missed) missedFaceIds.add(m.id);
    studio.highlightMissedFaces(missed.map((m) => m.id));
    setFoldUI(1, false);
    studio.triggerMissedInspect();
    audio.playSfx('oops');
    refreshOrderSlip();

    const names = missed.slice(0, 2).map((m) => m.label).join(' & ');
    const more = missed.length > 2 ? ` (+${missed.length - 2} more)` : '';
    resultBanner.classList.add('warn');
    resultStamp.textContent = 'Bare Cardboard Spotted!';
    resultMsg.textContent = `Oops! You missed the ${names}${more} — bare cardboard is showing! Unfold the net and measure every face.`;
    btnResultPrimary.textContent = 'Unfold & Fix';
    btnResultPrimary.onclick = () => {
      audio.playSfx('unfold');
      resultBanner.classList.remove('open');
      phase = 'unfold_measure';
      setFoldUI(0, false);
      syncGameHandleState();
    };
    btnResultSecondary.textContent = 'Keep Inspecting';
    btnResultSecondary.onclick = () => {
      resultBanner.classList.remove('open');
    };
    resultBanner.classList.add('open');
    syncGameHandleState();
    return;
  }

  // All faces measured! Now check exact orderedArea vs totalSurfaceArea
  if (orderedArea < lvl.totalSurfaceArea) {
    phase = 'folding_result';
    setFoldUI(1, false);
    studio.triggerMissedInspect();
    audio.playSfx('oops');
    resultBanner.classList.add('warn');
    resultStamp.textContent = 'Short on Wrapping Paper!';
    resultMsg.textContent = `You ordered ${orderedArea} cm², which is ${lvl.totalSurfaceArea - orderedArea} cm² too small! Add up all ${lvl.faces.length} measured faces.`;
    btnResultPrimary.textContent = 'Adjust Order';
    btnResultPrimary.onclick = () => {
      audio.playSfx('click');
      resultBanner.classList.remove('open');
      phase = 'unfold_measure';
      setFoldUI(0, false);
      syncGameHandleState();
    };
    btnResultSecondary.textContent = 'Close';
    btnResultSecondary.onclick = () => resultBanner.classList.remove('open');
    resultBanner.classList.add('open');
    syncGameHandleState();
    return;
  }

  if (orderedArea > lvl.totalSurfaceArea) {
    const excess = orderedArea - lvl.totalSurfaceArea;
    phase = 'folding_result';
    setFoldUI(1, false);
    studio.triggerWasteScraps(excess);
    audio.playSfx('oops');
    resultBanner.classList.add('warn');
    resultStamp.textContent = `${excess} cm² Paper Wasted!`;
    resultMsg.textContent = `The box is wrapped, but ordering ${orderedArea} cm² left ${excess} cm² of excess scraps! Order the exact surface area for Zero-Waste.`;
    btnResultPrimary.textContent = 'Adjust Order';
    btnResultPrimary.onclick = () => {
      audio.playSfx('click');
      resultBanner.classList.remove('open');
      phase = 'unfold_measure';
      syncGameHandleState();
    };
    btnResultSecondary.textContent = 'Close';
    btnResultSecondary.onclick = () => resultBanner.classList.remove('open');
    resultBanner.classList.add('open');
    syncGameHandleState();
    return;
  }

  // Exact cm² match! If this level has a Scrap Paper Budget sheet, open the packing step!
  if (lvl.scrapBudget) {
    phase = 'scrap_pack';
    scrapPacker.load(lvl.scrapBudget);
    scrapModal.classList.add('open');
    syncGameHandleState();
    return;
  }

  completeOrderSuccess();
}

function renderLevelsModal(): void {
  levelsGrid.innerHTML = '';
  LEVELS.forEach((lvl, idx) => {
    const done = saveData.completedLevels.includes(lvl.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `level-item${idx === levelIndex ? ' active' : ''}`;
    btn.innerHTML = `
      <strong>${lvl.orderNumber}: ${lvl.title} ${done ? '★' : ''}</strong>
      <span>${lvl.solidLabel} · ${lvl.totalSurfaceArea} cm²</span>
    `;
    btn.addEventListener('click', () => {
      ensureAudioUnlocked();
      audio.playSfx('click');
      levelsModal.classList.remove('open');
      loadLevel(idx);
    });
    levelsGrid.appendChild(btn);
  });
}

function startGame(): void {
  ensureAudioUnlocked();
  audio.playSfx('unfold');
  screen = 'playing';
  titleOverlay.classList.add('hidden');
  hudLayer.classList.remove('hidden');
  studio.setInteractionEnabled(true);
  loadLevel(levelIndex);
  syncGameHandleState();
}

// Wire DOM Events
btnStart.addEventListener('click', () => {
  if (btnStart.disabled) return;
  startGame();
});

btnMute.addEventListener('click', () => {
  ensureAudioUnlocked();
  audio.toggleMute();
  refreshMuteButton();
});

btnOrders.addEventListener('click', () => {
  ensureAudioUnlocked();
  audio.playSfx('click');
  renderLevelsModal();
  levelsModal.classList.add('open');
});

btnLevelsClose.addEventListener('click', () => {
  audio.playSfx('click');
  levelsModal.classList.remove('open');
});

btnFoldToggle.addEventListener('click', () => {
  ensureAudioUnlocked();
  const next = studio.getFoldCurrent() > 0.5 ? 0 : 1;
  setFoldUI(next, true);
});

foldSlider.addEventListener('input', () => {
  ensureAudioUnlocked();
  const t = Number(foldSlider.value) / 100;
  studio.setFoldTarget(t, false);
  btnFoldToggle.textContent = t > 0.5 ? 'Unfold Net' : 'Fold 3D Box';
  syncGameHandleState();
});

btnCamIso.addEventListener('click', () => {
  ensureAudioUnlocked();
  audio.playSfx('click');
  studio.setCameraPreset('iso');
});

btnCamTop.addEventListener('click', () => {
  ensureAudioUnlocked();
  audio.playSfx('click');
  studio.setCameraPreset('top');
});

btnCamBack.addEventListener('click', () => {
  ensureAudioUnlocked();
  audio.playSfx('click');
  studio.setCameraPreset('back');
});

document.querySelectorAll<HTMLButtonElement>('.step-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudioUnlocked();
    audio.playSfx('click');
    const delta = Number(btn.dataset.delta || '0');
    orderedArea = Math.max(0, Math.min(400, orderedArea + delta));
    refreshOrderSlip();
  });
});

btnUseSum.addEventListener('click', () => {
  ensureAudioUnlocked();
  audio.playSfx('click');
  orderedArea = getMeasuredSum();
  refreshOrderSlip();
});

btnSubmitOrder.addEventListener('click', () => {
  ensureAudioUnlocked();
  submitOrder();
});

popClose.addEventListener('click', () => {
  audio.playSfx('click');
  closeMeasurePopover();
});

btnScrapClose.addEventListener('click', () => {
  audio.playSfx('click');
  scrapModal.classList.remove('open');
  phase = 'unfold_measure';
  syncGameHandleState();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (measurePopover.classList.contains('open')) closeMeasurePopover();
    else if (scrapModal.classList.contains('open')) {
      scrapModal.classList.remove('open');
      phase = 'unfold_measure';
    } else if (levelsModal.classList.contains('open')) {
      levelsModal.classList.remove('open');
    }
  } else if ((e.key === 'r' || e.key === 'R') && scrapModal.classList.contains('open')) {
    scrapPacker.toggleRotate();
  } else if (e.key === ' ' && screen === 'playing' && !measurePopover.classList.contains('open') && !scrapModal.classList.contains('open')) {
    e.preventDefault();
    const next = studio.getFoldCurrent() > 0.5 ? 0 : 1;
    setFoldUI(next, true);
  }
});

// Simulation step (used by both rAF and window.game.sim)
function stepSimulation(dt: number): void {
  if (paused) return;
  if (screen === 'title') {
    titleDemoTime += dt;
    // Gently breathe fold/unfold in the background on the title screen!
    const demoFold = 0.5 + 0.5 * Math.cos(titleDemoTime * 0.75);
    studio.setFoldTarget(demoFold, false);
  }
  studio.step(dt);
  syncGameHandleState();
}

// Expose deterministic window.game handle for playtesting
window.game = {
  state: buildStateSnapshot(),
  sim(seconds: number) {
    const steps = Math.max(1, Math.round(seconds * 60));
    const fixedDt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      stepSimulation(Math.min(fixedDt, 0.05));
    }
    studio.render();
  },
  pause() {
    paused = true;
  },
  resume() {
    paused = false;
  },
  startGame() {
    startGame();
  },
  selectLevel(idx: number) {
    loadLevel(idx);
  },
  setFold(t: number) {
    setFoldUI(t, false, true);
  },
  measureFace(faceId: string) {
    markFaceMeasured(faceId);
  },
  measureAllFaces() {
    for (const f of currentLevel().faces) {
      markFaceMeasured(f.id);
    }
  },
  submitOrder(orderedCm2?: number) {
    submitOrder(orderedCm2);
  },
  autoPackScrap() {
    scrapPacker.autoPack();
  },
};

// Main loop with THREE.Timer
const timer = new THREE.Timer();
function animate(now: number): void {
  requestAnimationFrame(animate);
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.05);
  stepSimulation(dt);
  studio.render();
}

// Boot & async asset / shader warm-up
async function boot(): Promise<void> {
  // Load saved progress safely
  try {
    const loaded = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    saveData = {
      ...structuredClone(DEFAULT_SAVE),
      ...loaded,
      unlockedLevel: Number.isFinite(loaded.unlockedLevel) ? (loaded.unlockedLevel as number) : 0,
      highScore: Number.isFinite(loaded.highScore) ? (loaded.highScore as number) : 0,
      completedLevels: Array.isArray(loaded.completedLevels) ? loaded.completedLevels : [],
      starsByLevel: loaded.starsByLevel && typeof loaded.starsByLevel === 'object' ? loaded.starsByLevel : {},
    };
  } catch {
    saveData = structuredClone(DEFAULT_SAVE);
  }

  registerAutoSave(() => ({ [SAVE_KEY]: saveData }), { intervalMs: 12000 });

  // Load Level 1 onto the live workbench behind the title screen
  studio.loadLevel(LEVELS[0]);
  refreshOrderSlip();
  refreshMuteButton();

  // Preload audio buffers & 3D GLB models + shader warmup in parallel
  await Promise.all([
    audio.load({
      bgm: 'assets/audio/bgm_studio.mp3',
      fold: 'assets/audio/sfx_fold.wav',
      unfold: 'assets/audio/sfx_unfold.wav',
      measure: 'assets/audio/sfx_measure.wav',
      order: 'assets/audio/sfx_order.wav',
      success: 'assets/audio/sfx_success.wav',
      oops: 'assets/audio/sfx_oops.wav',
      snap: 'assets/audio/sfx_snap.wav',
      click: 'assets/audio/sfx_click.wav',
    }),
    studio.loadModelsAndWarmup(),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]);

  btnStart.disabled = false;
  btnStart.dataset.gate = 'ready';
  btnStart.textContent = 'Start Wrapping Studio';

  requestAnimationFrame(animate);
}

void boot();
