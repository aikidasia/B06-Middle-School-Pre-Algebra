import { TriangleGeometry, TrussChallenge } from '../types';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Solves exact 2D blueprint geometry (in meters, y-up negated to screen y-down)
 * for SSS, SAS, ASA, AAA, and SSA challenges.
 */
export function solveChallengeGeometry(ch: TrussChallenge): TriangleGeometry {
  const [p0, p1, p2] = ch.parts;

  if (ch.mode === 'SSS') {
    // Base is always the longest side (p0) so the hinge visually tests a + b vs c
    const base = p0.value;
    const left = p1.value;
    const right = p2.value;

    const a = { x: 0, y: 0 };
    const b = { x: base, y: 0 };

    if (left + right <= base + 1e-6) {
      return {
        a,
        b,
        c: { x: base * 0.5, y: 0 },
        sideAB: base,
        sideAC: left,
        sideBC: right,
        angleA: 0,
        angleB: 0,
        angleC: 180,
        closes: false,
        failReason: 'side_inequality',
        leftArmLen: left,
        rightArmLen: right,
      };
    }

    // Law of cosines for apex C
    const cosA = clamp((base * base + left * left - right * right) / (2 * base * left), -1, 1);
    const radA = Math.acos(cosA);
    const cx = left * Math.cos(radA);
    const cy = -left * Math.sin(radA);

    const cosB = clamp((base * base + right * right - left * left) / (2 * base * right), -1, 1);
    const degA = Math.round(radA * RAD2DEG);
    const degB = Math.round(Math.acos(cosB) * RAD2DEG);
    const degC = Math.max(1, 180 - degA - degB);

    return {
      a,
      b,
      c: { x: cx, y: cy },
      sideAB: base,
      sideAC: left,
      sideBC: right,
      angleA: degA,
      angleB: degB,
      angleC: degC,
      closes: true,
    };
  }

  if (ch.mode === 'SAS') {
    // p0 = base side, p1 = included angle at A, p2 = left side AC
    const base = p0.value;
    const angA = p1.value;
    const left = p2.value;

    const a = { x: 0, y: 0 };
    const b = { x: base, y: 0 };

    if (angA <= 0 || angA >= 180) {
      return {
        a,
        b,
        c: { x: base * 0.5, y: 0 },
        sideAB: base,
        sideAC: left,
        sideBC: base + left,
        angleA: angA,
        angleB: 0,
        angleC: 0,
        closes: false,
        failReason: 'angle_sum',
      };
    }

    const radA = angA * DEG2RAD;
    const cx = left * Math.cos(radA);
    const cy = -left * Math.sin(radA);
    const right = Math.hypot(base - cx, cy);
    const cosB = clamp((base * base + right * right - left * left) / (2 * base * right), -1, 1);
    const degB = Math.round(Math.acos(cosB) * RAD2DEG);
    const degC = Math.max(1, 180 - angA - degB);

    return {
      a,
      b,
      c: { x: cx, y: cy },
      sideAB: base,
      sideAC: left,
      sideBC: Math.round(right * 10) / 10,
      angleA: angA,
      angleB: degB,
      angleC: degC,
      closes: true,
    };
  }

  if (ch.mode === 'ASA') {
    // p0 = base side, p1 = angle at A, p2 = angle at B
    const base = p0.value;
    const angA = p1.value;
    const angB = p2.value;
    const a = { x: 0, y: 0 };
    const b = { x: base, y: 0 };

    if (angA + angB >= 180) {
      return {
        a,
        b,
        c: { x: base * 0.5, y: -base * 0.5 },
        sideAB: base,
        sideAC: base * 0.85,
        sideBC: base * 0.85,
        angleA: angA,
        angleB: angB,
        angleC: 0,
        closes: false,
        failReason: 'angle_sum',
        rayAngleA: angA,
        rayAngleB: angB,
      };
    }

    const angC = 180 - angA - angB;
    const sinC = Math.sin(angC * DEG2RAD);
    const left = (base * Math.sin(angB * DEG2RAD)) / sinC;
    const right = (base * Math.sin(angA * DEG2RAD)) / sinC;
    const radA = angA * DEG2RAD;

    return {
      a,
      b,
      c: { x: left * Math.cos(radA), y: -left * Math.sin(radA) },
      sideAB: base,
      sideAC: Math.round(left * 10) / 10,
      sideBC: Math.round(right * 10) / 10,
      angleA: angA,
      angleB: angB,
      angleC: angC,
      closes: true,
    };
  }

  if (ch.mode === 'AAA') {
    // p0 = angleA, p1 = angleB, p2 = angleC
    const angA = p0.value;
    const angB = p1.value;
    const angC = p2.value;
    const nominalBase = 8;
    const a = { x: 0, y: 0 };
    const b = { x: nominalBase, y: 0 };

    if (Math.abs(angA + angB + angC - 180) > 0.1) {
      return {
        a,
        b,
        c: { x: nominalBase * 0.5, y: -4 },
        sideAB: nominalBase,
        sideAC: 6,
        sideBC: 6,
        angleA: angA,
        angleB: angB,
        angleC: angC,
        closes: false,
        failReason: 'angle_sum',
        rayAngleA: angA,
        rayAngleB: angB,
      };
    }

    const sinC = Math.sin(angC * DEG2RAD);
    const left = (nominalBase * Math.sin(angB * DEG2RAD)) / sinC;
    const right = (nominalBase * Math.sin(angA * DEG2RAD)) / sinC;
    const radA = angA * DEG2RAD;

    return {
      a,
      b,
      c: { x: left * Math.cos(radA), y: -left * Math.sin(radA) },
      sideAB: nominalBase,
      sideAC: Math.round(left * 10) / 10,
      sideBC: Math.round(right * 10) / 10,
      angleA: angA,
      angleB: angB,
      angleC: angC,
      closes: true,
    };
  }

  // SSA Ambiguous case: p0 = known adjacent side AC (7m), p1 = angle at A (35°), p2 = swinging opposite side BC (5m)
  // Place A at (0,0), known side AC going up-right at angleA, and swinging side BC from C down to the horizontal ray from A!
  const sideAC = p0.value;
  const angA = p1.value;
  const sideBC = p2.value;
  const radA = angA * DEG2RAD;
  const cx = sideAC * Math.cos(radA);
  const cy = -sideAC * Math.sin(radA);
  const h = Math.abs(cy); // altitude from C to horizontal ray

  const a = { x: 0, y: 0 };
  if (sideBC < h - 1e-6) {
    return {
      a,
      b: { x: sideAC * 1.1, y: 0 },
      c: { x: cx, y: cy },
      sideAB: sideAC,
      sideAC,
      sideBC,
      angleA: angA,
      angleB: 0,
      angleC: 0,
      closes: false,
      failReason: 'side_inequality',
      leftArmLen: sideAC,
      rightArmLen: sideBC,
    };
  }

  const dx = Math.sqrt(Math.max(0, sideBC * sideBC - h * h));
  const b1x = cx + dx; // larger acute triangle
  const b2x = Math.max(0.5, cx - dx); // smaller obtuse triangle

  // Store C as apex, b as primary base pin, cAlt as alternate B pin (we handle SSA explicitly in renderer)
  return {
    a,
    b: { x: b1x, y: 0 },
    c: { x: cx, y: cy },
    cAlt: { x: b2x, y: 0 },
    sideAB: Math.round(b1x * 10) / 10,
    sideAC,
    sideBC,
    angleA: angA,
    angleB: Math.round(Math.asin(clamp(h / sideBC, -1, 1)) * RAD2DEG),
    angleC: Math.round(180 - angA - Math.asin(clamp(h / sideBC, -1, 1)) * RAD2DEG),
    closes: true,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
