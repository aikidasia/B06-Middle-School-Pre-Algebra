import type { Point, TransformCommand } from './types';

export const GRID_MIN = -8;
export const GRID_MAX = 8;

export function applyPointTransform(p: Point, cmd: TransformCommand): Point {
  switch (cmd.type) {
    case 'translate':
      return { x: p.x + cmd.dx, y: p.y + cmd.dy };
    case 'reflect':
      if (cmd.axis === 'x') {
        return { x: p.x, y: -p.y };
      }
      return { x: -p.x, y: p.y };
    case 'rotate':
      if (cmd.angle === 90) {
        // 90° CCW about origin: (x, y) -> (-y, x)
        return { x: -p.y, y: p.x };
      }
      if (cmd.angle === -90) {
        // 90° CW about origin: (x, y) -> (y, -x)
        return { x: p.y, y: -p.x };
      }
      // 180° about origin: (x, y) -> (-x, -y)
      return { x: -p.x, y: -p.y };
  }
}

export function applyPolygonTransform(vertices: Point[], cmd: TransformCommand): Point[] {
  return vertices.map((p) => applyPointTransform(p, cmd));
}

export function applySequence(vertices: Point[], commands: TransformCommand[]): Point[] {
  let current = vertices.map((p) => ({ x: p.x, y: p.y }));
  for (const cmd of commands) {
    current = applyPolygonTransform(current, cmd);
  }
  return current;
}

export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Interpolates a single rigid motion step from startVertices using t in [0, 1].
 * - Translation: linear displacement (exact congruence at every frame)
 * - Rotation: exact circular arc around origin (0, 0) (exact congruence at every frame)
 * - Reflection: smooth 3D-style flip across the mirror axis using cos(pi * t)
 */
export function interpolateTransform(
  startVertices: Point[],
  cmd: TransformCommand,
  rawT: number
): Point[] {
  const t = easeInOutCubic(rawT);
  switch (cmd.type) {
    case 'translate':
      return startVertices.map((p) => ({
        x: p.x + cmd.dx * t,
        y: p.y + cmd.dy * t,
      }));
    case 'reflect': {
      const scale = Math.cos(Math.PI * t); // 1 -> 0 -> -1
      if (cmd.axis === 'x') {
        return startVertices.map((p) => ({
          x: p.x,
          y: p.y * scale,
        }));
      }
      return startVertices.map((p) => ({
        x: p.x * scale,
        y: p.y,
      }));
    }
    case 'rotate': {
      const rad = (cmd.angle * Math.PI) / 180 * t;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      return startVertices.map((p) => ({
        x: p.x * cos - p.y * sin,
        y: p.x * sin + p.y * cos,
      }));
    }
  }
}

export function polygonsMatch(a: Point[], b: Point[]): boolean {
  if (a.length !== b.length) return false;
  const key = (p: Point) => `${Math.round(p.x)},${Math.round(p.y)}`;
  const setA = new Set(a.map(key));
  if (setA.size !== a.length) return false;
  for (const p of b) {
    if (!setA.has(key(p))) return false;
  }
  return true;
}

export function getCentroid(vertices: Point[]): Point {
  if (vertices.length === 0) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const p of vertices) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / vertices.length, y: sy / vertices.length };
}

export function formatSigned(n: number): string {
  if (n > 0) return `+ ${n}`;
  if (n < 0) return `- ${Math.abs(n)}`;
  return '';
}

export function formatCommandLabel(cmd: TransformCommand): string {
  switch (cmd.type) {
    case 'translate': {
      const xExpr = cmd.dx === 0 ? 'x' : `x ${formatSigned(cmd.dx)}`;
      const yExpr = cmd.dy === 0 ? 'y' : `y ${formatSigned(cmd.dy)}`;
      return `(x, y) → (${xExpr}, ${yExpr})`;
    }
    case 'reflect':
      return cmd.axis === 'x' ? 'Reflect over x-axis' : 'Reflect over y-axis';
    case 'rotate':
      if (cmd.angle === 90) return 'Rotate 90° CCW';
      if (cmd.angle === -90) return 'Rotate 90° CW';
      return 'Rotate 180°';
  }
}

export function formatCommandShortTag(cmd: TransformCommand): string {
  switch (cmd.type) {
    case 'translate':
      return 'SLIDE';
    case 'reflect':
      return 'FLIP';
    case 'rotate':
      return 'TURN';
  }
}

export function getCommandAccentColor(cmd: TransformCommand): string {
  switch (cmd.type) {
    case 'translate':
      return '#00f5ff';
    case 'reflect':
      return '#ff2bd6';
    case 'rotate':
      return '#ffd166';
  }
}
