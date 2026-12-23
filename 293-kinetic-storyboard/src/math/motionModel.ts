import {
  EvalResult,
  MissionDef,
  SegmentMeta,
  SegmentType,
  SimSample,
} from '../types';

export const STAGE_MIN_DIST = 0;
export const STAGE_MAX_DIST = 100;

export const SEGMENT_CATALOG: Record<SegmentType, SegmentMeta> = {
  steady: {
    type: 'steady',
    label: 'Steady Speed',
    shortLabel: 'Steady',
    kind: 'Linear',
    cardClass: 'linear',
    color: '#249689',
    deltaDist: 20,
    slopeHint: '+10 m/s',
    description: 'Constant positive slope — smooth steady forward cruise.',
  },
  sprint: {
    type: 'sprint',
    label: 'Fast Sprint',
    shortLabel: 'Sprint',
    kind: 'Linear',
    cardClass: 'linear',
    color: '#1b7a70',
    deltaDist: 40,
    slopeHint: '+20 m/s',
    description: 'Steep linear slope — high constant forward speed.',
  },
  pause: {
    type: 'pause',
    label: 'Stationary Pause',
    shortLabel: 'Pause',
    kind: 'Stop',
    cardClass: 'stop',
    color: '#6b7688',
    deltaDist: 0,
    slopeHint: '0 m/s',
    description: 'Flat horizontal line — rover stops completely!',
  },
  reverse: {
    type: 'reverse',
    label: 'Return Slope',
    shortLabel: 'Reverse',
    kind: 'Linear',
    cardClass: 'reverse',
    color: '#e55944',
    deltaDist: -30,
    slopeHint: '-15 m/s',
    description: 'Negative linear slope — rover reverses back toward start.',
  },
  accel: {
    type: 'accel',
    label: 'Quadratic Accel',
    shortLabel: 'Accel ↑',
    kind: 'Nonlinear',
    cardClass: 'nonlinear',
    color: '#e29d22',
    deltaDist: 30,
    slopeHint: '0 → 30 m/s',
    description: 'Upward parabola — speed increases smoothly every second.',
  },
  decel: {
    type: 'decel',
    label: 'Decel Curve',
    shortLabel: 'Decel ↷',
    kind: 'Nonlinear',
    cardClass: 'nonlinear',
    color: '#d97706',
    deltaDist: 30,
    slopeHint: '30 → 0 m/s',
    description: 'Flattening curve — starts fast and glides gently to a stop.',
  },
};

export const SEGMENT_ORDER: SegmentType[] = [
  'steady',
  'sprint',
  'pause',
  'reverse',
  'accel',
  'decel',
];

/**
 * Evaluates local displacement Δd(u), instantaneous velocity v(u), and acceleration a(u)
 * for a single segment of duration D at local time u ∈ [0, D].
 */
export function evalLocalSegment(
  type: SegmentType,
  u: number,
  D: number
): { dd: number; v: number; a: number } {
  const frac = Math.max(0, Math.min(1, u / D));
  switch (type) {
    case 'steady': {
      const v = 20 / D; // +10 m/s for D=2
      return { dd: v * u, v, a: 0 };
    }
    case 'sprint': {
      const v = 40 / D; // +20 m/s for D=2
      return { dd: v * u, v, a: 0 };
    }
    case 'pause': {
      return { dd: 0, v: 0, a: 0 };
    }
    case 'reverse': {
      const v = -30 / D; // -15 m/s for D=2
      return { dd: v * u, v, a: 0 };
    }
    case 'accel': {
      // d(u) = 30 * (u/D)^2 => v(u) = 60*u / D^2 (0 -> 30 m/s), a = 60/D^2 = +15 m/s^2
      const dd = 30 * frac * frac;
      const v = (60 * frac) / D;
      const a = 60 / (D * D);
      return { dd, v, a };
    }
    case 'decel': {
      // d(u) = 30 * (1 - (1 - u/D)^2) => v(u) = 60*(1 - u/D)/D (30 -> 0 m/s), a = -15 m/s^2
      const rem = 1 - frac;
      const dd = 30 * (1 - rem * rem);
      const v = (60 * rem) / D;
      const a = -60 / (D * D);
      return { dd, v, a };
    }
  }
}

export interface TimelineSimulation {
  dt: number;
  totalDuration: number;
  samples: SimSample[];
  loopCleared: boolean;
  loopStalled: boolean;
  maxLoopEntrySpeed: number;
}

/**
 * Evaluates a purely kinematic planned curve (used for ghost targets and baseline planned curve).
 */
export function evalPlannedAt(
  segments: (SegmentType | null)[],
  initialDist: number,
  slotDuration: number,
  t: number
): { dist: number; speed: number; accel: number; slotIndex: number; seg: SegmentType | null } {
  const clampedT = Math.max(0, t);
  let baseDist = initialDist;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const startT = i * slotDuration;
    const endT = startT + slotDuration;
    if (clampedT < endT || i === segments.length - 1) {
      const u = Math.max(0, Math.min(slotDuration, clampedT - startT));
      if (!seg) {
        return { dist: baseDist, speed: 0, accel: 0, slotIndex: i, seg: null };
      }
      const { dd, v, a } = evalLocalSegment(seg, u, slotDuration);
      const rawDist = baseDist + dd;
      const clampedDist = Math.max(STAGE_MIN_DIST, Math.min(STAGE_MAX_DIST, rawDist));
      const hitWall = rawDist < STAGE_MIN_DIST || rawDist > STAGE_MAX_DIST;
      return {
        dist: clampedDist,
        speed: hitWall ? 0 : v,
        accel: hitWall ? 0 : a,
        slotIndex: i,
        seg,
      };
    }
    if (seg) {
      const { dd } = evalLocalSegment(seg, slotDuration, slotDuration);
      baseDist = Math.max(STAGE_MIN_DIST, Math.min(STAGE_MAX_DIST, baseDist + dd));
    }
  }
  return {
    dist: baseDist,
    speed: 0,
    accel: 0,
    slotIndex: Math.max(0, segments.length - 1),
    seg: segments[segments.length - 1] ?? null,
  };
}

/**
 * Pre-simulates the entire timeline at 50 Hz (dt = 0.02s) including Stunt Director
 * physics (headwind momentum drag & loop-de-loop gravity well).
 */
export function simulateTimeline(
  mission: MissionDef,
  segments: (SegmentType | null)[]
): TimelineSimulation {
  const dt = 0.02;
  const totalDuration = mission.slotCount * mission.slotDuration;
  const steps = Math.round(totalDuration / dt);
  const samples: SimSample[] = [];

  let actualDist = mission.initialDistance;
  let loopEntered = false;
  let loopCleared = false;
  let loopStalled = false;
  let maxLoopEntrySpeed = 0;
  let recentPeakSpeed = 0;
  let stallPeakDist = mission.stuntLoop ? mission.stuntLoop.startDist : 0;

  for (let s = 0; s <= steps; s++) {
    const t = Math.min(totalDuration, Number((s * dt).toFixed(4)));
    const planned = evalPlannedAt(segments, mission.initialDistance, mission.slotDuration, t);

    let actualSpeed = planned.speed;
    let inWind = false;
    let inLoop = false;
    let loopProgress = 0;

    // 1. Headwind Gust Zone: saps velocity while inside wind zone
    if (mission.headwind) {
      const hw = mission.headwind;
      if (
        t >= hw.startTime &&
        t <= hw.endTime &&
        actualDist >= hw.startDist &&
        actualDist <= hw.endDist
      ) {
        inWind = true;
        if (actualSpeed > 0) {
          actualSpeed = Math.max(-2, actualSpeed - hw.dragSpeed);
        } else if (actualSpeed === 0) {
          actualSpeed = -1.5; // gentle wind pushback if parked in gale
        } else {
          actualSpeed = actualSpeed - hw.dragSpeed * 0.4;
        }
      }
    }

    // Track rolling entry speed over the approach window (~0.14s) so boundary transitions
    // right at the loop entrance (e.g. Accel ending at 40m -> Sprint) preserve entry momentum.
    recentPeakSpeed = Math.max(actualSpeed, recentPeakSpeed * 0.96);

    // 2. Loop-de-Loop Gravity Well
    if (mission.stuntLoop) {
      const lp = mission.stuntLoop;
      const loopSpan = lp.endDist - lp.startDist;
      if (!loopCleared && !loopStalled && actualDist >= lp.startDist && actualSpeed > 0) {
        if (!loopEntered) {
          loopEntered = true;
          const entrySpeed = Math.max(actualSpeed, recentPeakSpeed);
          maxLoopEntrySpeed = Math.max(maxLoopEntrySpeed, entrySpeed);
          if (entrySpeed < lp.minEntrySpeed) {
            // Not enough entry momentum: will stall partway up!
            loopStalled = true;
            stallPeakDist = lp.startDist + loopSpan * 0.36;
          }
        }
      }

      if (loopStalled) {
        if (actualDist > lp.startDist - 4) {
          // Gravity pulls rover back out of loop
          const pull = actualDist >= stallPeakDist ? -14 : -9;
          actualSpeed = Math.min(actualSpeed * 0.25, pull);
        } else {
          actualSpeed = 0;
        }
        if (actualDist >= lp.startDist && actualDist <= lp.endDist) {
          inLoop = true;
          loopProgress = Math.max(0, Math.min(0.38, (actualDist - lp.startDist) / loopSpan));
        }
      } else if (loopEntered && !loopCleared) {
        if (actualDist >= lp.startDist && actualDist <= lp.endDist) {
          inLoop = true;
          loopProgress = Math.max(0, Math.min(1, (actualDist - lp.startDist) / loopSpan));
        } else if (actualDist > lp.endDist) {
          loopCleared = true;
        }
      }
    }

    // Status tag for live stage callout
    let statusTag = 'READY';
    if (loopStalled) {
      statusTag = 'STALLED! NEED MORE SPEED';
    } else if (inLoop) {
      statusTag = 'LOOP-DE-LOOP!';
    } else if (inWind) {
      statusTag = `HEADWIND -${mission.headwind!.dragSpeed} m/s`;
    } else if (!planned.seg) {
      statusTag = 'EMPTY SLOT';
    } else if (Math.abs(actualSpeed) < 0.25) {
      statusTag = 'STOPPED • SLOPE = 0';
    } else if (planned.seg === 'accel') {
      statusTag = 'ACCELERATING (CURVE ↑)';
    } else if (planned.seg === 'decel') {
      statusTag = 'DECELERATING (CURVE ↷)';
    } else if (actualSpeed < 0) {
      statusTag = 'REVERSING (NEG SLOPE)';
    } else if (planned.seg === 'sprint') {
      statusTag = 'STEEP SLOPE • FAST';
    } else {
      statusTag = 'STEADY LINEAR SLOPE';
    }

    samples.push({
      t,
      plannedDist: planned.dist,
      actualDist,
      plannedSpeed: planned.speed,
      actualSpeed,
      accel: planned.accel,
      activeSlotIndex: planned.slotIndex,
      activeSegment: planned.seg,
      inLoop,
      loopProgress,
      loopStalled,
      loopCleared,
      inWind,
      statusTag,
    });

    // Advance actualDist for next step
    if (s < steps) {
      actualDist = Math.max(
        STAGE_MIN_DIST,
        Math.min(STAGE_MAX_DIST, actualDist + actualSpeed * dt)
      );
    }
  }

  return {
    dt,
    totalDuration,
    samples,
    loopCleared,
    loopStalled,
    maxLoopEntrySpeed,
  };
}

export function sampleAtTime(sim: TimelineSimulation, t: number): SimSample {
  if (sim.samples.length === 0) {
    return {
      t: 0,
      plannedDist: 0,
      actualDist: 0,
      plannedSpeed: 0,
      actualSpeed: 0,
      accel: 0,
      activeSlotIndex: 0,
      activeSegment: null,
      inLoop: false,
      loopProgress: 0,
      loopStalled: false,
      loopCleared: false,
      inWind: false,
      statusTag: 'READY',
    };
  }
  const idx = Math.max(
    0,
    Math.min(sim.samples.length - 1, Math.round(t / sim.dt))
  );
  return sim.samples[idx];
}

/**
 * Evaluates whether the player's storyboard passes the mission's checkpoints & stunt criteria.
 */
export function evaluateMission(
  mission: MissionDef,
  sim: TimelineSimulation,
  segments: (SegmentType | null)[]
): EvalResult {
  if (mission.category === 'sandbox') {
    return {
      passed: true,
      stars: 3,
      accuracy: 100,
      headline: 'SANDBOX PLAYBACK COMPLETE',
      feedback: 'Try toggling Distance–Time and Speed–Time to compare slopes and curves!',
      checkpointHits: [],
    };
  }

  const checkpointHits: boolean[] = [];
  let totalError = 0;
  let failedReason = '';

  // Check stunt loop first if present
  if (mission.stuntLoop && !sim.loopCleared) {
    if (sim.loopStalled) {
      return {
        passed: false,
        stars: 0,
        accuracy: 35,
        headline: 'CUT! LOOP STALLED',
        feedback: `Entry speed was ${Math.round(sim.maxLoopEntrySpeed)} m/s, but the gravity loop needs ≥ ${mission.stuntLoop.minEntrySpeed} m/s. Try Quadratic Accel or Sprint leading into 40m!`,
        checkpointHits: mission.checkpoints.map(() => false),
      };
    }
    return {
      passed: false,
      stars: 0,
      accuracy: 25,
      headline: 'CUT! DID NOT REACH LOOP',
      feedback: `Steepen your slopes so the rover enters the 40m–65m loop at ≥ ${mission.stuntLoop.minEntrySpeed} m/s!`,
      checkpointHits: mission.checkpoints.map(() => false),
    };
  }

  for (const cp of mission.checkpoints) {
    const sample = sampleAtTime(sim, cp.time);
    const prevSample = sampleAtTime(sim, Math.max(0, cp.time - 0.1));
    const err = Math.abs(sample.actualDist - cp.distance);
    const minSpeedAtMark = Math.min(
      Math.abs(sample.actualSpeed),
      Math.abs(prevSample.actualSpeed)
    );
    const stoppedOk = !cp.requireStopped || minSpeedAtMark < 1.2;
    const hit = err <= cp.tolerance && stoppedOk;
    checkpointHits.push(hit);
    totalError += err;

    if (!hit && !failedReason) {
      if (cp.requireStopped && !stoppedOk) {
        failedReason = `At t=${cp.time}s (${cp.label}), the rover was still moving (${Math.round(prevSample.actualSpeed)} m/s)! Use a flat Stationary Pause (slope = 0) to stop.`;
      } else {
        const dir = sample.actualDist < cp.distance ? 'short of' : 'past';
        failedReason = `At t=${cp.time}s (${cp.label}), rover was at ${Math.round(sample.actualDist)}m (${dir} the ${cp.distance}m mark). Adjust your slopes!`;
      }
    }
  }

  const allHit = checkpointHits.every(Boolean);
  const avgErr =
    mission.checkpoints.length > 0 ? totalError / mission.checkpoints.length : 0;
  const accuracy = Math.max(0, Math.min(100, Math.round(100 - avgErr * 2.5)));

  if (!allHit) {
    if (mission.headwind) {
      failedReason += ' Watch the dashed coral line — headwind saps -10 m/s!';
    }
    return {
      passed: false,
      stars: 0,
      accuracy,
      headline: 'CUT! RETAKE NEEDED',
      feedback: failedReason || 'Missed a cue mark. Adjust your graph segments and try again!',
      checkpointHits,
    };
  }

  // Check if player used nonlinear curves when mission highlights them
  const usedNonlinear = segments.some((s) => s === 'accel' || s === 'decel');
  let stars = 3;
  if (avgErr > 6) stars = 2;
  if (avgErr > 11) stars = 1;

  let praise = 'Every mark hit right on cue!';
  if (mission.id === 'take1_camera') {
    praise = 'Spot on! You paired steady linear slope, a flat zero-slope stop, and a steep sprint.';
  } else if (mission.id === 'take2_pause_reverse') {
    praise = 'Brilliant directing! Flat line paused cleanly at 40m, then negative slope reversed smoothly.';
  } else if (mission.id === 'take3_accel') {
    praise = usedNonlinear
      ? 'Silky smooth! Your quadratic acceleration and deceleration curves nailed the soft stop.'
      : 'You hit the marks! Try Quadratic Accel + Decel Curve to see how nonlinear curves change speed.';
  } else if (mission.id === 'stunt1_loop') {
    praise = `Cleared the 360° Gravity Loop at ${Math.round(sim.maxLoopEntrySpeed)} m/s and stuck the landing!`;
  } else if (mission.id === 'stunt2_headwind') {
    praise = 'Awesome adaptation! Your steeper speed slopes powered right through the -10 m/s headwind!';
  }

  return {
    passed: true,
    stars,
    accuracy,
    headline: `THAT'S A WRAP! ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`,
    feedback: praise,
    checkpointHits,
  };
}

/**
 * Classifies a user's freehand drag vector (dx_seconds, dy_meters) and curvature
 * into the closest piecewise segment type so sketching on the graph feels effortless.
 */
export function classifySketchDrag(
  dyMeters: number,
  midOffsetMeters: number
): SegmentType {
  if (Math.abs(dyMeters) < 7) return 'pause';
  if (dyMeters < -7) return 'reverse';
  // Positive climb: check curvature vs linear steepness
  if (dyMeters >= 20 && dyMeters <= 36) {
    if (midOffsetMeters < -3.5) return 'accel'; // bowed downward -> convex accelerating curve
    if (midOffsetMeters > 3.5) return 'decel'; // bowed upward -> concave decelerating curve
  }
  if (dyMeters >= 31) return 'sprint';
  return 'steady';
}
