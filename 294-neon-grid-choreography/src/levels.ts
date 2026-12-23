import { applySequence } from './math';
import type { LevelDef, Point, TransformCommand } from './types';

function makeLevel(
  id: number,
  name: string,
  subtitle: string,
  budget: number,
  start: Point[],
  solution: TransformCommand[],
  hint: string
): LevelDef {
  return {
    id,
    name,
    subtitle,
    budget,
    start,
    target: applySequence(start, solution),
    solution,
    hint,
  };
}

export const LEVELS: LevelDef[] = [
  makeLevel(
    1,
    'Opening Slide',
    'Single Translation',
    1,
    [
      { x: -6, y: -3 },
      { x: -2, y: -3 },
      { x: -5, y: 0 },
    ],
    [{ type: 'translate', dx: 7, dy: 5 }],
    'Compare vertex A at (-6, -3) with its target corner at (1, 2): slide +7 in x and +5 in y.'
  ),
  makeLevel(
    2,
    'Mirror Stage',
    'Reflection over Y-Axis',
    1,
    [
      { x: -6, y: 1 },
      { x: -3, y: 1 },
      { x: -3, y: 3 },
      { x: -5, y: 3 },
      { x: -5, y: 6 },
      { x: -6, y: 6 },
    ],
    [{ type: 'reflect', axis: 'y' }],
    'The L-frame faces the opposite direction across the vertical axis. Try Reflect over y-axis.'
  ),
  makeLevel(
    3,
    'Quarter Spin',
    '90° CCW Rotation',
    1,
    [
      { x: 2, y: 1 },
      { x: 6, y: 1 },
      { x: 6, y: 3 },
      { x: 3, y: 4 },
    ],
    [{ type: 'rotate', angle: 90 }],
    'A 90° CCW turn about the origin maps (x, y) → (-y, x), swinging Quadrant I into Quadrant II.'
  ),
  makeLevel(
    4,
    'Flip & Glide',
    '2-Step Reflection + Slide',
    2,
    [
      { x: -6, y: 2 },
      { x: -2, y: 2 },
      { x: -5, y: 6 },
    ],
    [
      { type: 'reflect', axis: 'x' },
      { type: 'translate', dx: 7, dy: 1 },
    ],
    'First flip upside-down across the x-axis, then slide right into Quadrant IV.'
  ),
  makeLevel(
    5,
    'Origin Half-Turn',
    '2-Step 180° Turn + Slide',
    2,
    [
      { x: 2, y: 2 },
      { x: 6, y: 2 },
      { x: 6, y: 4 },
      { x: 4, y: 4 },
      { x: 4, y: 6 },
      { x: 2, y: 6 },
    ],
    [
      { type: 'rotate', angle: 180 },
      { type: 'translate', dx: 2, dy: 7 },
    ],
    'Spin 180° about the origin so the L-frame points upside-down, then translate up to dock.'
  ),
  makeLevel(
    6,
    'Clockwise Encore',
    '2-Step 90° CW + Reflection',
    2,
    [
      { x: -5, y: 2 },
      { x: -1, y: 3 },
      { x: -2, y: 6 },
      { x: -4, y: 5 },
    ],
    [
      { type: 'rotate', angle: -90 },
      { type: 'reflect', axis: 'y' },
    ],
    'Rotate 90° CW into Quadrant I, then reflect across the y-axis back into Quadrant II.'
  ),
  makeLevel(
    7,
    'Triple Spotlight',
    '3-Step Slide + Turn + Flip',
    3,
    [
      { x: -6, y: -5 },
      { x: -3, y: -5 },
      { x: -3, y: -4 },
      { x: -5, y: -4 },
      { x: -5, y: -1 },
      { x: -6, y: -1 },
    ],
    [
      { type: 'translate', dx: 7, dy: 6 },
      { type: 'rotate', angle: 90 },
      { type: 'reflect', axis: 'x' },
    ],
    'Slide into Quadrant I (+7, +6), rotate 90° CCW, then reflect across the x-axis.'
  ),
  makeLevel(
    8,
    'Grand Finale',
    '3-Step Flip + Turn + Slide',
    3,
    [
      { x: -6, y: 1 },
      { x: -2, y: 1 },
      { x: -3, y: 4 },
      { x: -5, y: 5 },
    ],
    [
      { type: 'reflect', axis: 'y' },
      { type: 'rotate', angle: -90 },
      { type: 'translate', dx: -6, dy: 8 },
    ],
    'Reflect over the y-axis, turn 90° CW into Quadrant IV, then slide (-6, +8) to the finale.'
  ),
];
