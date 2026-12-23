import { DISTRICTS } from './districts';
import type {
  AngleRuleId,
  DistrictDef,
  FloatingCallout,
  PersistedProgress,
  PublicGameState,
  PulseWave,
  RoadDef,
  ScreenMode,
  SignalChallenge,
  SignalStatus,
  Streetcar,
} from './types';

export interface CalibrationResult {
  ok: boolean;
  reason: string;
  districtCleared: boolean;
  pointsAwarded: number;
}

const STREETCAR_COLORS = ['#38bdf8', '#2dd4bf', '#fbbf24', '#a78bfa', '#f472b6'];

export class CitySimulation {
  screen: ScreenMode = 'title';
  districtIndex = 0;
  score = 0;
  combo = 1;
  maxCombo = 1;
  attempts = 0;
  correctCount = 0;
  elapsed = 0;
  paused = false;

  progress: PersistedProgress = {
    unlockedDistrict: 0,
    clearedDistricts: [],
    bestScore: 0,
  };

  statuses: Map<string, SignalStatus> = new Map();
  activeChallengeId: string | null = null;
  hoveredChallengeId: string | null = null;
  lastJamReason = '';

  streetcars: Streetcar[] = [];
  pulses: PulseWave[] = [];
  callouts: FloatingCallout[] = [];
  private nextCarId = 1;
  private districtClearDelay = -1;

  onStateChange?: () => void;
  onDistrictCleared?: () => void;

  constructor() {
    this.loadDistrict(0, false);
  }

  get district(): DistrictDef {
    return DISTRICTS[this.districtIndex] ?? DISTRICTS[0];
  }

  get activeChallenge(): SignalChallenge | null {
    if (!this.activeChallengeId) return null;
    return this.district.challenges.find((c) => c.id === this.activeChallengeId) ?? null;
  }

  hydrateProgress(saved: PersistedProgress): void {
    this.progress = {
      unlockedDistrict: Math.max(0, Math.min(DISTRICTS.length - 1, saved.unlockedDistrict ?? 0)),
      clearedDistricts: Array.isArray(saved.clearedDistricts) ? saved.clearedDistricts : [],
      bestScore: Math.max(0, saved.bestScore ?? 0),
    };
    this.onStateChange?.();
  }

  startPlay(districtIdx = this.districtIndex): void {
    this.screen = 'playing';
    this.loadDistrict(districtIdx, true);
    this.onStateChange?.();
  }

  loadDistrict(index: number, autoSelectFirst: boolean): void {
    this.districtIndex = Math.max(0, Math.min(DISTRICTS.length - 1, index));
    this.statuses.clear();
    this.pulses = [];
    this.callouts = [];
    this.districtClearDelay = -1;
    this.attempts = 0;
    this.correctCount = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.lastJamReason = '';

    for (const ch of this.district.challenges) {
      this.statuses.set(ch.id, 'pending');
    }

    this.activeChallengeId = autoSelectFirst ? (this.district.challenges[0]?.id ?? null) : null;
    this.spawnStreetcars();
    this.onStateChange?.();
  }

  private spawnStreetcars(): void {
    this.streetcars = [];
    const d = this.district;
    d.roads.forEach((road, rIdx) => {
      const count = road.kind === 'transversal' ? 2 : 3;
      const dir: 1 | -1 = road.flowDir ?? (rIdx % 2 === 0 ? 1 : -1);
      for (let i = 0; i < count; i++) {
        const t = (i + 0.25 + (rIdx % 2) * 0.12) / count;
        this.streetcars.push({
          id: this.nextCarId++,
          roadId: road.id,
          t: t % 1,
          dir,
          baseSpeed: 0.085 + ((rIdx + i) % 3) * 0.012,
          speed: 0.085,
          boostTimer: 0,
          stopped: false,
          braking: false,
          color: STREETCAR_COLORS[(rIdx * 2 + i) % STREETCAR_COLORS.length],
          length: 28,
        });
      }
    });
  }

  selectChallenge(id: string | null): void {
    if (id === null) {
      this.activeChallengeId = null;
      this.onStateChange?.();
      return;
    }
    const ch = this.district.challenges.find((c) => c.id === id);
    if (!ch) return;
    if (this.statuses.get(ch.id) === 'synced') return;
    this.activeChallengeId = ch.id;
    this.pulses.push({
      x: ch.intersection.x,
      y: ch.intersection.y,
      radius: 16,
      maxRadius: 92,
      alpha: 0.75,
      color: '#38bdf8',
    });
    this.onStateChange?.();
  }

  focusNextPending(): SignalChallenge | null {
    const jammed = this.district.challenges.find((c) => this.statuses.get(c.id) === 'jammed');
    if (jammed) {
      this.selectChallenge(jammed.id);
      return jammed;
    }
    const pending = this.district.challenges.find((c) => this.statuses.get(c.id) === 'pending');
    if (pending) {
      this.selectChallenge(pending.id);
      return pending;
    }
    return null;
  }

  hasAnyJam(): boolean {
    for (const status of this.statuses.values()) {
      if (status === 'jammed') return true;
    }
    return false;
  }

  clearJam(challengeId?: string): void {
    const id = challengeId ?? this.activeChallengeId;
    if (!id) return;
    if (this.statuses.get(id) === 'jammed') {
      this.statuses.set(id, 'pending');
      this.lastJamReason = '';
      const ch = this.district.challenges.find((c) => c.id === id);
      if (ch) {
        this.pulses.push({
          x: ch.intersection.x,
          y: ch.intersection.y,
          radius: 18,
          maxRadius: 96,
          alpha: 0.8,
          color: '#38bdf8',
        });
      }
      this.onStateChange?.();
    }
  }

  submitCalibration(rule: AngleRuleId, value: number): CalibrationResult {
    const ch = this.activeChallenge;
    if (!ch) {
      return { ok: false, reason: 'Select an intersection signal first.', districtCleared: false, pointsAwarded: 0 };
    }
    if (this.statuses.get(ch.id) === 'jammed') {
      return {
        ok: false,
        reason: 'Clear the Gridlock Jam first before re-calibrating.',
        districtCleared: false,
        pointsAwarded: 0,
      };
    }

    this.attempts += 1;
    const ruleOk = rule === ch.correctRule;
    const valOk = Math.round(value) === ch.correctValue;

    if (ruleOk && valOk) {
      this.statuses.set(ch.id, 'synced');
      this.correctCount += 1;
      const pts = 150 * this.combo;
      this.score += pts;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (this.score > this.progress.bestScore) {
        this.progress.bestScore = this.score;
      }

      // Launch Green-Wave corridor burst!
      this.pulses.push(
        {
          x: ch.intersection.x,
          y: ch.intersection.y,
          radius: 14,
          maxRadius: 190,
          alpha: 0.95,
          color: '#10b981',
        },
        {
          x: ch.intersection.x,
          y: ch.intersection.y,
          radius: 8,
          maxRadius: 120,
          alpha: 0.85,
          color: '#34d399',
        }
      );

      this.callouts.push({
        x: ch.intersection.x,
        y: ch.intersection.y - 34,
        vy: -38,
        text: `GREEN WAVE +${pts}`,
        color: '#34d399',
        alpha: 1,
        life: 0,
        maxLife: 1.5,
      });

      // Speed boost all streetcars for a snappy green-wave corridor feel
      for (const car of this.streetcars) {
        car.boostTimer = 2.6;
        car.stopped = false;
        car.braking = false;
      }

      const allSynced = this.district.challenges.every((c) => this.statuses.get(c.id) === 'synced');
      if (allSynced) {
        this.activeChallengeId = null;
        if (!this.progress.clearedDistricts.includes(this.districtIndex)) {
          this.progress.clearedDistricts.push(this.districtIndex);
        }
        if (this.districtIndex + 1 < DISTRICTS.length) {
          this.progress.unlockedDistrict = Math.max(this.progress.unlockedDistrict, this.districtIndex + 1);
        }
        this.districtClearDelay = 1.05;
      } else {
        const nextPending = this.district.challenges.find((c) => this.statuses.get(c.id) === 'pending');
        this.activeChallengeId = nextPending?.id ?? null;
      }

      this.onStateChange?.();
      return {
        ok: true,
        reason: `${ch.code} synchronized! Green-Wave Corridor open (+${pts} Upgrade Pts).`,
        districtCleared: allSynced,
        pointsAwarded: pts,
      };
    } else {
      // Gridlock Jam!
      this.statuses.set(ch.id, 'jammed');
      this.combo = 1;
      let prefix = '';
      if (!ruleOk && !valOk) {
        prefix = 'Both the angle rule and value need adjustment. ';
      } else if (!ruleOk) {
        prefix = 'Value is right, but check the angle relationship tag! ';
      } else {
        prefix = 'Angle rule is right, but check the arithmetic! ';
      }
      this.lastJamReason = prefix + ch.jamHint;

      this.pulses.push({
        x: ch.intersection.x,
        y: ch.intersection.y,
        radius: 16,
        maxRadius: 150,
        alpha: 0.95,
        color: '#f43f5e',
      });

      this.callouts.push({
        x: ch.intersection.x,
        y: ch.intersection.y - 34,
        vy: -26,
        text: 'GRIDLOCK JAM!',
        color: '#fb7185',
        alpha: 1,
        life: 0,
        maxLife: 1.6,
      });

      this.onStateChange?.();
      return {
        ok: false,
        reason: this.lastJamReason,
        districtCleared: false,
        pointsAwarded: 0,
      };
    }
  }

  get accuracyPercent(): number {
    if (this.attempts === 0) return 100;
    return Math.round((this.correctCount / this.attempts) * 100);
  }

  get syncedCount(): number {
    let n = 0;
    for (const st of this.statuses.values()) {
      if (st === 'synced') n += 1;
    }
    return n;
  }

  private getRoadById(id: string): RoadDef | undefined {
    return this.district.roads.find((r) => r.id === id);
  }

  step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += clampedDt;

    if (this.districtClearDelay > 0) {
      this.districtClearDelay -= clampedDt;
      if (this.districtClearDelay <= 0) {
        this.districtClearDelay = -1;
        this.screen = 'district_complete';
        this.onDistrictCleared?.();
        this.onStateChange?.();
      }
    }

    // Update pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += (p.maxRadius - p.radius) * Math.min(1, clampedDt * 4.2) + clampedDt * 55;
      p.alpha = Math.max(0, 1 - p.radius / p.maxRadius);
      if (p.radius >= p.maxRadius) {
        this.pulses.splice(i, 1);
      }
    }

    // Update floating callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += clampedDt;
      c.y += c.vy * clampedDt;
      c.alpha = Math.max(0, 1 - c.life / c.maxLife);
      if (c.life >= c.maxLife) {
        this.callouts.splice(i, 1);
      }
    }

    // Update streetcars
    const challenges = this.district.challenges;
    for (const car of this.streetcars) {
      const road = this.getRoadById(car.roadId);
      if (!road) continue;

      if (car.boostTimer > 0) {
        car.boostTimer = Math.max(0, car.boostTimer - clampedDt);
      }

      const cx = road.p1.x + (road.p2.x - road.p1.x) * car.t;
      const cy = road.p1.y + (road.p2.y - road.p1.y) * car.t;
      const dx = (road.p2.x - road.p1.x) * car.dir;
      const dy = (road.p2.y - road.p1.y) * car.dir;
      const roadLen = Math.hypot(dx, dy) || 1;
      const ux = dx / roadLen;
      const uy = dy / roadLen;

      // Check if approaching a jammed or pending intersection
      let shouldStop = false;
      let shouldSlow = false;

      if (this.screen === 'playing') {
        for (const ch of challenges) {
          const st = this.statuses.get(ch.id);
          if (st === 'synced') continue;
          const vx = ch.intersection.x - cx;
          const vy = ch.intersection.y - cy;
          const forwardDist = vx * ux + vy * uy;
          const perpDist = Math.abs(-vx * uy + vy * ux);
          if (perpDist < 26) {
            if (st === 'jammed' && forwardDist > 22 && forwardDist < 120) {
              shouldStop = true;
              break;
            }
            if (st === 'pending' && forwardDist > 26 && forwardDist < 82) {
              shouldSlow = true;
            }
          }
        }
      }

      // Also avoid overlapping another streetcar on the same road ahead
      for (const other of this.streetcars) {
        if (other.id === car.id || other.roadId !== car.roadId || other.dir !== car.dir) continue;
        let diff = (other.t - car.t) * car.dir;
        if (diff < 0) diff += 1;
        if (diff > 0.001 && diff < 0.09) {
          shouldStop = true;
          break;
        }
      }

      car.stopped = shouldStop;
      car.braking = shouldStop || shouldSlow;

      const targetSpeed = shouldStop
        ? 0
        : shouldSlow
          ? car.baseSpeed * 0.35
          : car.boostTimer > 0
            ? car.baseSpeed * 2.15
            : car.baseSpeed;

      car.speed += (targetSpeed - car.speed) * Math.min(1, clampedDt * 6.5);
      car.t += car.speed * car.dir * clampedDt;
      if (car.t > 1) car.t -= 1;
      if (car.t < 0) car.t += 1;
    }
  }

  getPublicState(): PublicGameState {
    const jammed: string[] = [];
    for (const [id, st] of this.statuses.entries()) {
      if (st === 'jammed') jammed.push(id);
    }
    const active = this.activeChallenge;
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      combo: this.combo,
      maxCombo: this.maxCombo,
      districtIndex: this.districtIndex,
      districtName: this.district.name,
      syncedCount: this.syncedCount,
      totalSignals: this.district.challenges.length,
      activeChallengeId: this.activeChallengeId,
      jammedSignals: jammed,
      player: active
        ? { x: Math.round(active.intersection.x), y: Math.round(active.intersection.y) }
        : { x: 600, y: 350 },
    };
  }
}
