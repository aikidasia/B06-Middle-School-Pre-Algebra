import type { CustomGearPart, RuleGearSpec, RuleType } from '../types';

export const RULE_GEARS: RuleGearSpec[] = [
  {
    id: 'merger',
    name: 'MERGER',
    lawName: 'Product Rule',
    formula: 'xᵃ · xᵇ → xᵃ⁺ᵇ',
    keyNum: 1,
    colorHex: '#38f2ff',
    colorInt: 0x38f2ff,
    spriteKey: 'gear_merger',
    spritePath: 'assets/sprites/gear_merger.png',
  },
  {
    id: 'splitter',
    name: 'SPLITTER',
    lawName: 'Quotient Rule',
    formula: 'xᵃ ÷ xᵇ → xᵃ⁻ᵇ',
    keyNum: 2,
    colorHex: '#ffae34',
    colorInt: 0xffae34,
    spriteKey: 'gear_splitter',
    spritePath: 'assets/sprites/gear_splitter.png',
  },
  {
    id: 'power',
    name: 'POWER',
    lawName: 'Power of a Power',
    formula: '(xᵃ)ᵇ → xᵃ·ᵇ',
    keyNum: 3,
    colorHex: '#ff4fd8',
    colorInt: 0xff4fd8,
    spriteKey: 'gear_power',
    spritePath: 'assets/sprites/gear_power.png',
  },
  {
    id: 'inverter',
    name: 'INVERTER',
    lawName: 'Negative Exponent',
    formula: 'x⁻ᵃ ↔ 1/xᵃ',
    keyNum: 4,
    colorHex: '#34f59a',
    colorInt: 0x34f59a,
    spriteKey: 'gear_inverter',
    spritePath: 'assets/sprites/gear_inverter.png',
  },
  {
    id: 'zero',
    name: 'ZERO',
    lawName: 'Zero Exponent',
    formula: 'x⁰ → 1',
    keyNum: 5,
    colorHex: '#c58cff',
    colorInt: 0xc58cff,
    spriteKey: 'gear_zero',
    spritePath: 'assets/sprites/gear_zero.png',
  },
];

export const RULE_BY_ID: Record<RuleType, RuleGearSpec> = RULE_GEARS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<RuleType, RuleGearSpec>,
);

export const CUSTOM_GEAR_PARTS: CustomGearPart[] = [
  {
    id: 'overclock_cap',
    name: 'Overclock Capacitor',
    effect: 'Amplifies equation completion score by +25%.',
    bonusTag: '+25% SCORE',
    colorHex: '#38f2ff',
    colorInt: 0x38f2ff,
  },
  {
    id: 'pressure_damper',
    name: 'Pressure Damper',
    effect: 'Absorbs overload shockwaves so gears do not shuffle.',
    bonusTag: 'NO SHUFFLE',
    colorHex: '#34f59a',
    colorInt: 0x34f59a,
  },
  {
    id: 'quantum_coil',
    name: 'Quantum Spark Coil',
    effect: 'Grants +1 bonus Quantum Spark on every Energy Surge.',
    bonusTag: '+1 SPARK',
    colorHex: '#ff4fd8',
    colorInt: 0xff4fd8,
  },
  {
    id: 'chrono_flywheel',
    name: 'Chrono Flywheel',
    effect: 'Extends the clockwork rhythm bonus timer by +6 seconds.',
    bonusTag: '+6s RHYTHM',
    colorHex: '#ffae34',
    colorInt: 0xffae34,
  },
  {
    id: 'harmonic_resonator',
    name: 'Harmonic Resonator',
    effect: 'Extends Energy Surge duration by +1 extra solved equation.',
    bonusTag: '+1 SURGE EQ',
    colorHex: '#c58cff',
    colorInt: 0xc58cff,
  },
];
