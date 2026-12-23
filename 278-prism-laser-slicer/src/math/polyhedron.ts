import * as THREE from 'three';
import type { PlaneConfig, ShapeType, SolidType } from '../types';

export interface Polyhedron {
  /** Each face is an ordered CCW loop of 3D vertices viewed from outside. */
  faces: THREE.Vector3[][];
}

export interface CrossSectionResult {
  vertices3D: THREE.Vector3[];
  vertices2D: THREE.Vector2[];
  shape: ShapeType;
  label: string;
  normal: THREE.Vector3;
  center: THREE.Vector3;
  area: number;
}

export interface SliceResult {
  hasIntersection: boolean;
  positive: Polyhedron;
  negative: Polyhedron;
  crossSection: CrossSectionResult | null;
}

export const SOLID_LABELS: Record<SolidType, string> = {
  rectangular_prism: 'Right Rectangular Prism',
  triangular_prism: 'Right Triangular Prism',
  hexagonal_prism: 'Right Hexagonal Prism',
  square_pyramid: 'Square Pyramid',
  triangular_pyramid: 'Triangular Pyramid',
};

export const SHAPE_LABELS: Record<ShapeType, string> = {
  triangle: 'Triangle',
  rectangle: 'Rectangle',
  trapezoid: 'Trapezoid',
  pentagon: 'Pentagon',
  hexagon: 'Hexagon',
};

const EPS = 1e-4;

/** Convert PlaneConfig (pitch/yaw/offset in degrees) to unit normal and signed offset d (dot(p,n)=d). */
export function planeConfigToNormalOffset(cfg: PlaneConfig): {
  normal: THREE.Vector3;
  offset: number;
  quaternion: THREE.Quaternion;
} {
  // pitch = 0 -> horizontal plane -> normal = (0, 1, 0)
  // pitch = 90 -> vertical plane -> normal lies in XZ plane rotated by yaw
  const pitchRad = THREE.MathUtils.degToRad(cfg.pitch);
  const yawRad = THREE.MathUtils.degToRad(cfg.yaw);
  const euler = new THREE.Euler(pitchRad, yawRad, 0, 'YXZ');
  const quaternion = new THREE.Quaternion().setFromEuler(euler);
  const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion).normalize();
  return { normal, offset: cfg.offset, quaternion };
}

/** Angular difference in degrees between two undirected planes (0° to 90°). */
export function planeAngleDeltaDeg(a: PlaneConfig, b: PlaneConfig): number {
  const na = planeConfigToNormalOffset(a).normal;
  const nb = planeConfigToNormalOffset(b).normal;
  const dot = Math.min(1, Math.abs(na.dot(nb)));
  return THREE.MathUtils.radToDeg(Math.acos(dot));
}

/** Rotate/scale a polyhedron cleanly into a new Polyhedron (used for warping inner cores). */
export function transformPolyhedron(poly: Polyhedron, matrix: THREE.Matrix4): Polyhedron {
  return {
    faces: poly.faces.map((face) => face.map((v) => v.clone().applyMatrix4(matrix))),
  };
}

/** Ensure face vertices are wound CCW when viewed from outside (outward normal away from centroid). */
function orientFacesOutward(faces: THREE.Vector3[][]): THREE.Vector3[][] {
  const centroid = new THREE.Vector3();
  let count = 0;
  for (const f of faces) {
    for (const v of f) {
      centroid.add(v);
      count++;
    }
  }
  if (count > 0) centroid.divideScalar(count);

  return faces.map((f) => {
    const faceCenter = new THREE.Vector3();
    for (const v of f) faceCenter.add(v);
    faceCenter.divideScalar(f.length);
    const e1 = new THREE.Vector3().subVectors(f[1], f[0]);
    const e2 = new THREE.Vector3().subVectors(f[2], f[0]);
    const n = new THREE.Vector3().crossVectors(e1, e2);
    const outward = new THREE.Vector3().subVectors(faceCenter, centroid);
    if (n.dot(outward) < 0) {
      return [...f].reverse();
    }
    return f;
  });
}

function createRightPrism(basePtsXZ: [number, number][], height: number): Polyhedron {
  const halfH = height * 0.5;
  const n = basePtsXZ.length;
  const bottom = basePtsXZ.map(([x, z]) => new THREE.Vector3(x, -halfH, z));
  const top = basePtsXZ.map(([x, z]) => new THREE.Vector3(x, halfH, z));

  const faces: THREE.Vector3[][] = [];
  faces.push(top.map((v) => v.clone()));
  faces.push([...bottom].reverse().map((v) => v.clone()));

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([bottom[i].clone(), bottom[j].clone(), top[j].clone(), top[i].clone()]);
  }
  return { faces: orientFacesOutward(faces) };
}

function createRightPyramid(basePtsXZ: [number, number][], height: number): Polyhedron {
  // Center vertically so visual mass sits nicely around y=0
  const yBase = -height * 0.42;
  const yApex = height * 0.58;
  const n = basePtsXZ.length;
  const base = basePtsXZ.map(([x, z]) => new THREE.Vector3(x, yBase, z));
  const apex = new THREE.Vector3(0, yApex, 0);

  const faces: THREE.Vector3[][] = [];
  faces.push([...base].reverse().map((v) => v.clone()));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([base[i].clone(), base[j].clone(), apex.clone()]);
  }
  return { faces: orientFacesOutward(faces) };
}

export function createSolidPolyhedron(type: SolidType, scale = 1): Polyhedron {
  let poly: Polyhedron;
  switch (type) {
    case 'rectangular_prism': {
      const w = 0.92;
      const d = 0.68;
      poly = createRightPrism(
        [
          [-w, -d],
          [w, -d],
          [w, d],
          [-w, d],
        ],
        2.05,
      );
      break;
    }
    case 'triangular_prism': {
      const r = 1.18;
      const pts: [number, number][] = [];
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      poly = createRightPrism(pts, 2.05);
      break;
    }
    case 'hexagonal_prism': {
      const r = 1.08;
      const pts: [number, number][] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      poly = createRightPrism(pts, 1.98);
      break;
    }
    case 'square_pyramid': {
      const s = 1.02;
      poly = createRightPyramid(
        [
          [-s, -s],
          [s, -s],
          [s, s],
          [-s, s],
        ],
        2.25,
      );
      break;
    }
    case 'triangular_pyramid': {
      const r = 1.28;
      const pts: [number, number][] = [];
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      poly = createRightPyramid(pts, 2.25);
      break;
    }
  }

  if (scale !== 1) {
    const m = new THREE.Matrix4().makeScale(scale, scale, scale);
    return transformPolyhedron(poly, m);
  }
  return poly;
}

/** Clip a convex 3D polygon against half-space dot(p, n) >= d (if keepPositive) or <= d. */
function clipPolygonByPlane(
  face: THREE.Vector3[],
  normal: THREE.Vector3,
  offset: number,
  keepPositive: boolean,
  capCollector?: THREE.Vector3[],
): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const sign = keepPositive ? 1 : -1;
  const n = face.length;

  for (let i = 0; i < n; i++) {
    const curr = face[i];
    const next = face[(i + 1) % n];
    const dCurr = (curr.dot(normal) - offset) * sign;
    const dNext = (next.dot(normal) - offset) * sign;

    const currIn = dCurr >= -EPS;
    const nextIn = dNext >= -EPS;

    if (currIn) {
      out.push(curr.clone());
      if (Math.abs(dCurr) <= EPS && capCollector) {
        capCollector.push(curr.clone());
      }
    }

    if ((dCurr > EPS && dNext < -EPS) || (dCurr < -EPS && dNext > EPS)) {
      const t = dCurr / (dCurr - dNext);
      const inter = new THREE.Vector3().lerpVectors(curr, next, t);
      out.push(inter);
      if (capCollector) capCollector.push(inter.clone());
    }
  }

  // Deduplicate consecutive near-identical vertices
  const cleaned: THREE.Vector3[] = [];
  for (const v of out) {
    if (cleaned.length === 0 || cleaned[cleaned.length - 1].distanceTo(v) > 1e-3) {
      cleaned.push(v);
    }
  }
  if (cleaned.length > 1 && cleaned[0].distanceTo(cleaned[cleaned.length - 1]) <= 1e-3) {
    cleaned.pop();
  }
  return cleaned;
}

function buildPlaneBasis(normal: THREE.Vector3): { u: THREE.Vector3; v: THREE.Vector3 } {
  const ref = Math.abs(normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(ref, normal).normalize();
  const v = new THREE.Vector3().crossVectors(normal, u).normalize();
  return { u, v };
}

function polygonArea2D(pts: THREE.Vector2[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
}

/** Remove tiny sliver edges & nearly collinear vertices so classification is rock-solid. */
function simplifyPolygonLoop(
  pts3D: THREE.Vector3[],
  pts2D: THREE.Vector2[],
): { pts3D: THREE.Vector3[]; pts2D: THREE.Vector2[] } {
  let a3 = [...pts3D];
  let a2 = [...pts2D];

  // Merge very short edges (< 0.055 units)
  let changed = true;
  while (changed && a2.length > 3) {
    changed = false;
    for (let i = 0; i < a2.length; i++) {
      const j = (i + 1) % a2.length;
      if (a2[i].distanceTo(a2[j]) < 0.055) {
        a2[i] = a2[i].clone().add(a2[j]).multiplyScalar(0.5);
        a3[i] = a3[i].clone().add(a3[j]).multiplyScalar(0.5);
        a2.splice(j, 1);
        a3.splice(j, 1);
        changed = true;
        break;
      }
    }
  }

  // Remove nearly collinear vertices (turn angle < 5°)
  changed = true;
  while (changed && a2.length > 3) {
    changed = false;
    for (let i = 0; i < a2.length; i++) {
      const prev = a2[(i - 1 + a2.length) % a2.length];
      const curr = a2[i];
      const next = a2[(i + 1) % a2.length];
      const e1 = new THREE.Vector2().subVectors(curr, prev).normalize();
      const e2 = new THREE.Vector2().subVectors(next, curr).normalize();
      if (e1.dot(e2) > Math.cos(THREE.MathUtils.degToRad(5))) {
        a2.splice(i, 1);
        a3.splice(i, 1);
        changed = true;
        break;
      }
    }
  }

  return { pts3D: a3, pts2D: a2 };
}

function classifyPolygon2D(pts: THREE.Vector2[]): { shape: ShapeType; label: string } {
  const n = pts.length;
  if (n <= 3) {
    return { shape: 'triangle', label: 'Triangle' };
  }
  if (n === 4) {
    const edges = [
      new THREE.Vector2().subVectors(pts[1], pts[0]),
      new THREE.Vector2().subVectors(pts[2], pts[1]),
      new THREE.Vector2().subVectors(pts[3], pts[2]),
      new THREE.Vector2().subVectors(pts[0], pts[3]),
    ];
    const lens = edges.map((e) => e.length());
    const dirs = edges.map((e) => e.clone().normalize());

    let allRightAngles = true;
    for (let i = 0; i < 4; i++) {
      const dot = Math.abs(dirs[i].dot(dirs[(i + 1) % 4]));
      if (dot > Math.sin(THREE.MathUtils.degToRad(9.5))) {
        allRightAngles = false;
        break;
      }
    }
    if (allRightAngles) {
      const minLen = Math.min(...lens);
      const maxLen = Math.max(...lens);
      const isSquare = maxLen - minLen <= maxLen * 0.12;
      return {
        shape: 'rectangle',
        label: isSquare ? 'Square (Rectangle)' : 'Rectangle',
      };
    }
    return { shape: 'trapezoid', label: 'Trapezoid' };
  }
  if (n === 5) {
    return { shape: 'pentagon', label: 'Pentagon' };
  }
  return { shape: 'hexagon', label: 'Hexagon' };
}

export function slicePolyhedron(poly: Polyhedron, cfg: PlaneConfig): SliceResult {
  const { normal, offset } = planeConfigToNormalOffset(cfg);

  const posFaces: THREE.Vector3[][] = [];
  const negFaces: THREE.Vector3[][] = [];
  const rawCapPoints: THREE.Vector3[] = [];

  for (const face of poly.faces) {
    const pFace = clipPolygonByPlane(face, normal, offset, true, rawCapPoints);
    if (pFace.length >= 3) posFaces.push(pFace);
    const nFace = clipPolygonByPlane(face, normal, offset, false);
    if (nFace.length >= 3) negFaces.push(nFace);
  }

  // Deduplicate cap points
  const uniqueCap: THREE.Vector3[] = [];
  for (const pt of rawCapPoints) {
    if (!uniqueCap.some((u) => u.distanceTo(pt) < 0.015)) {
      uniqueCap.push(pt);
    }
  }

  if (uniqueCap.length < 3 || posFaces.length === 0 || negFaces.length === 0) {
    return {
      hasIntersection: false,
      positive: { faces: posFaces },
      negative: { faces: negFaces },
      crossSection: null,
    };
  }

  const center = new THREE.Vector3();
  for (const p of uniqueCap) center.add(p);
  center.divideScalar(uniqueCap.length);

  const { u, v } = buildPlaneBasis(normal);
  const projected = uniqueCap.map((p) => {
    const rel = new THREE.Vector3().subVectors(p, center);
    const x = rel.dot(u);
    const y = rel.dot(v);
    return { p, v2: new THREE.Vector2(x, y), angle: Math.atan2(y, x) };
  });
  projected.sort((a, b) => a.angle - b.angle);

  const simplified = simplifyPolygonLoop(
    projected.map((item) => item.p),
    projected.map((item) => item.v2),
  );

  const area = polygonArea2D(simplified.pts2D);
  if (simplified.pts2D.length < 3 || area < 0.03) {
    return {
      hasIntersection: false,
      positive: { faces: posFaces },
      negative: { faces: negFaces },
      crossSection: null,
    };
  }

  const { shape, label } = classifyPolygon2D(simplified.pts2D);

  // Add cap faces to close both halves
  const capCCW = simplified.pts3D.map((p) => p.clone());
  const capCW = [...capCCW].reverse();
  // Negative half has outward normal +normal (CCW in u,v); Positive half has outward normal -normal (CW)
  negFaces.push(capCCW);
  posFaces.push(capCW);

  return {
    hasIntersection: true,
    positive: { faces: posFaces },
    negative: { faces: negFaces },
    crossSection: {
      vertices3D: simplified.pts3D,
      vertices2D: simplified.pts2D,
      shape,
      label,
      normal,
      center,
      area,
    },
  };
}

/** Build non-indexed flat-shaded Three.js BufferGeometry + crisp edge line geometry for a Polyhedron. */
export function buildPolyhedronMeshes(poly: Polyhedron): {
  meshGeo: THREE.BufferGeometry;
  edgeGeo: THREE.BufferGeometry;
} {
  const positions: number[] = [];
  const edgePositions: number[] = [];

  for (const face of poly.faces) {
    if (face.length < 3) continue;
    const p0 = face[0];
    for (let i = 1; i < face.length - 1; i++) {
      const p1 = face[i];
      const p2 = face[i + 1];
      positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
    for (let i = 0; i < face.length; i++) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      edgePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }

  const meshGeo = new THREE.BufferGeometry();
  meshGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  meshGeo.computeVertexNormals();

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));

  return { meshGeo, edgeGeo };
}

/** Build filled BufferGeometry + border LineLoop geometry for the illuminated 2D cross-section polygon. */
export function buildCrossSectionGeometry(cs: CrossSectionResult): {
  fillGeo: THREE.BufferGeometry;
  borderGeo: THREE.BufferGeometry;
} {
  const pts = cs.vertices3D;
  const fillPos: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) {
    fillPos.push(
      pts[0].x,
      pts[0].y,
      pts[0].z,
      pts[i].x,
      pts[i].y,
      pts[i].z,
      pts[i + 1].x,
      pts[i + 1].y,
      pts[i + 1].z,
    );
  }
  const fillGeo = new THREE.BufferGeometry();
  fillGeo.setAttribute('position', new THREE.Float32BufferAttribute(fillPos, 3));
  fillGeo.computeVertexNormals();

  const borderPos: number[] = [];
  for (const p of pts) {
    borderPos.push(p.x, p.y, p.z);
  }
  const borderGeo = new THREE.BufferGeometry();
  borderGeo.setAttribute('position', new THREE.Float32BufferAttribute(borderPos, 3));

  return { fillGeo, borderGeo };
}
