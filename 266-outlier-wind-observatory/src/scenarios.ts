import type { ScenarioDef } from './types';

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'coastal-breeze',
    index: 0,
    name: 'Coastal Breeze',
    tag: 'BASELINE · SYMMETRIC',
    brief:
      'Slide any dot to watch the amber Mean fulcrum & emerald Median line respond. Then drag the 5 box-plot handles (Min, Q1, Med, Q3, Max) to match the dots and Lock Report.',
    hint: 'Count 9 dots: Median is the 5th dot (16). Q1 is midpoint of lower 4 dots (13), Q3 of upper 4 dots (19).',
    axisMin: 0,
    axisMax: 30,
    tickStep: 5,
    initialDots: [10, 12, 14, 14, 16, 18, 18, 20, 22],
    initialHandles: { min: 6, q1: 10, med: 15, q3: 21, max: 26 },
    windBaseSpeed: 0.45,
  },
  {
    id: 'valley-gust',
    index: 1,
    name: 'Valley Gust',
    tag: 'SINGLE OUTLIER',
    brief:
      'A sudden 42 mph gust spikes the station log! Notice how the coral outlier pulls the amber Mean fulcrum right while the Median holds steady. Lock the exact 5-number summary.',
    hint: 'With 9 readings, Median stays at 14 even with the 42 mph outlier. Lower 4: [8,10,12,12] → Q1 = 11. Upper 4: [15,16,18,42] → Q3 = 17.',
    axisMin: 0,
    axisMax: 45,
    tickStep: 5,
    initialDots: [8, 10, 12, 12, 14, 15, 16, 18, 42],
    initialHandles: { min: 5, q1: 12, med: 20, q3: 28, max: 38 },
    windBaseSpeed: 0.72,
  },
  {
    id: 'mountain-squall',
    index: 2,
    name: 'Mountain Squall',
    tag: 'RIGHT-SKEWED · MULTI-OUTLIER',
    brief:
      'Two high-altitude squalls (39 & 45 mph) skew the ridge data. Compare the wide upper whisker against the tight IQR box, then align all 5 quartile handles.',
    hint: '11 dots: Median is the 6th dot (16). Lower 5: [10,12,12,14,15] → Q1 = 12. Upper 5: [18,20,22,39,45] → Q3 = 22.',
    axisMin: 0,
    axisMax: 50,
    tickStep: 5,
    initialDots: [10, 12, 12, 14, 15, 16, 18, 20, 22, 39, 45],
    initialHandles: { min: 5, q1: 15, med: 22, q3: 32, max: 40 },
    windBaseSpeed: 0.95,
  },
  {
    id: 'sensor-overload',
    index: 3,
    name: 'Sensor Overload',
    tag: 'MEAN FULCRUM OFFLINE',
    brief:
      'Storm static has knocked the Mean fulcrum sensor offline! Rely on the resistant Median and ordered dot counts to lock the meteorological box plot.',
    hint: '9 dots: Min = 14, Max = 46, Median (5th) = 22. Lower 4: [14,16,18,20] → Q1 = 17. Upper 4: [24,26,28,46] → Q3 = 27.',
    axisMin: 0,
    axisMax: 50,
    tickStep: 5,
    initialDots: [14, 16, 18, 20, 22, 24, 26, 28, 46],
    initialHandles: { min: 10, q1: 18, med: 25, q3: 33, max: 42 },
    overload: true,
    windBaseSpeed: 1.15,
  },
  {
    id: 'hurricane-gusts',
    index: 4,
    name: 'Hurricane Gusts',
    tag: 'SEVERE · SHIFTING OUTLIERS',
    brief:
      'Category-3 gusts surge every few seconds! Watch the coral outliers shift the Mean & Max whisker while Q1, Median, and Q3 stay rock-solid. Track the peak and lock the report!',
    hint: '11 readings: Q1 (18), Median (21), and Q3 (26) stay rock-solid while the coral hurricane gusts surge! Match Min (16) and track the live Max gust before clicking Lock.',
    axisMin: 0,
    axisMax: 60,
    tickStep: 10,
    initialDots: [16, 17, 18, 19, 20, 21, 22, 24, 26, 48, 55],
    initialHandles: { min: 10, q1: 18, med: 26, q3: 36, max: 46 },
    hurricane: true,
    shiftingIndices: [9, 10],
    windBaseSpeed: 1.65,
  },
];

export interface LabPreset {
  id: string;
  label: string;
  dots: number[];
}

export const LAB_PRESETS: LabPreset[] = [
  {
    id: 'symmetric',
    label: 'Symmetric',
    dots: [15, 20, 20, 25, 25, 25, 30, 30, 35],
  },
  {
    id: 'outlier',
    label: 'Extreme Outlier',
    dots: [12, 14, 15, 16, 16, 18, 19, 20, 54],
  },
  {
    id: 'bimodal',
    label: 'Two Clusters',
    dots: [10, 12, 12, 14, 24, 38, 40, 40, 42],
  },
];
