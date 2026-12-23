import type { BlueprintDef } from '../types';

export interface JewelGlassSwatch {
  name: string;
  hex: number;
  css: string;
  accentCss: string;
}

export const JEWEL_PALETTE: JewelGlassSwatch[] = [
  { name: 'Amber', hex: 0xf09c2b, css: '#f09c2b', accentCss: '#ffe29c' },
  { name: 'Cobalt', hex: 0x2f76d8, css: '#2f76d8', accentCss: '#8ec4ff' },
  { name: 'Emerald', hex: 0x24a86e, css: '#24a86e', accentCss: '#8ef5c4' },
  { name: 'Ruby', hex: 0xc93545, css: '#c93545', accentCss: '#ff96a1' },
  { name: 'Amethyst', hex: 0x8d4cd4, css: '#8d4cd4', accentCss: '#d6b0ff' },
  { name: 'Topaz', hex: 0xd98026, css: '#d98026', accentCss: '#ffd499' },
  { name: 'Sapphire', hex: 0x2557b8, css: '#2557b8', accentCss: '#89b0ff' },
  { name: 'Teal', hex: 0x1e9e96, css: '#1e9e96', accentCss: '#8ff2eb' },
];

export const BLUEPRINTS: BlueprintDef[] = [
  {
    id: 'nave-oculus',
    roman: 'I',
    name: 'Nave Oculus',
    subtitle: 'Foundational Vertical, Complementary & Supplementary Locks',
    rings: [
      { count: 6, radiusNorm: 0.68, angleOffsetRad: -Math.PI / 2 },
    ],
    difficulty: 1,
    allowedRules: ['vertical', 'complementary', 'supplementary'],
    sunbeamSpeed: 0.14,
    sunbeamArcRad: 0.72,
  },
  {
    id: 'transept-rose',
    roman: 'II',
    name: 'Transept Rose',
    subtitle: 'Two-Sided Algebraic Ribs & Adjacent Known Spans',
    rings: [
      { count: 8, radiusNorm: 0.72, angleOffsetRad: -Math.PI / 2 },
    ],
    difficulty: 2,
    allowedRules: ['vertical', 'complementary', 'supplementary', 'adjacent'],
    sunbeamSpeed: 0.18,
    sunbeamArcRad: 0.62,
  },
  {
    id: 'grand-lantern',
    roman: 'III',
    name: 'Grand Lantern',
    subtitle: 'Dual-Ring Cathedral Ribs with Shifting Sunbeams',
    rings: [
      { count: 4, radiusNorm: 0.44, angleOffsetRad: -Math.PI / 4 },
      { count: 6, radiusNorm: 0.80, angleOffsetRad: -Math.PI / 2 },
    ],
    difficulty: 3,
    allowedRules: ['vertical', 'complementary', 'supplementary', 'adjacent'],
    sunbeamSpeed: 0.22,
    sunbeamArcRad: 0.56,
  },
  {
    id: 'celestial-crown',
    roman: 'IV',
    name: 'Celestial Crown',
    subtitle: 'Master Glazier Dome — Full Twelve-Junction Interlock',
    rings: [
      { count: 4, radiusNorm: 0.43, angleOffsetRad: 0 },
      { count: 8, radiusNorm: 0.81, angleOffsetRad: -Math.PI / 2 },
    ],
    difficulty: 4,
    allowedRules: ['vertical', 'complementary', 'supplementary', 'adjacent'],
    sunbeamSpeed: 0.26,
    sunbeamArcRad: 0.52,
  },
];
