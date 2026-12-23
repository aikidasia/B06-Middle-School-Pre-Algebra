import type { ExhibitLevel } from './types';

export const EXHIBIT_LEVELS: ExhibitLevel[] = [
  {
    id: 1,
    name: 'Coral Cove Corner',
    clientName: 'Dr. Marina Vance',
    brief: 'Weld two rectangular reef tanks into an L-shape around the central concrete pillar.',
    gridWidth: 10,
    gridDepth: 8,
    pillars: [{ gx: 5, gz: 4, width: 2, depth: 2, height: 3.4 }],
    modules: [
      {
        id: 'L1_A',
        label: 'Main Reef Bay',
        kind: 'rect',
        width: 4,
        depth: 2,
        height: 2,
        accentColor: '#38bdf8',
      },
      {
        id: 'L1_B',
        label: 'Side Lagoon',
        kind: 'rect',
        width: 2,
        depth: 3,
        height: 2,
        accentColor: '#22d3ee',
      },
    ],
    // L1_A at (3,2) -> x:[3..7], z:[2..4]
    // L1_B at (3,4) -> x:[3..5], z:[4..7]
    // Shared seam: x:[3..5] at z=4, len=2, h=2 => 4 m² (2 sides = 8 m² saved)
    // Pillar at (5,4) -> x:[5..7], z:[4..6] tucks right into the L-corner!
    suggestedPlacements: [
      { moduleId: 'L1_A', gx: 3, gz: 2, rot: 0 },
      { moduleId: 'L1_B', gx: 3, gz: 4, rot: 0 },
    ],
    patienceSeconds: 240,
  },
  {
    id: 2,
    name: 'Reef Wedge Gallery',
    clientName: 'Curator Leo Chen',
    brief: 'Combine a rectangular viewing hall with a 3-4-5 right-triangular prism nose around the pillar.',
    gridWidth: 10,
    gridDepth: 8,
    pillars: [{ gx: 6, gz: 4, width: 2, depth: 2, height: 3.4 }],
    modules: [
      {
        id: 'L2_A',
        label: 'Viewing Hall',
        kind: 'rect',
        width: 4,
        depth: 3,
        height: 2,
        accentColor: '#38bdf8',
      },
      {
        id: 'L2_B',
        label: 'Triangular Bow',
        kind: 'tri',
        width: 3,
        depth: 4,
        height: 2,
        accentColor: '#34d399',
      },
    ],
    // L2_A at (2,3) -> x:[2..6], z:[3..6]
    // L2_B at (6,3) rot=270? Let's check:
    // For tri (w=3, d=4) local: (0,0), (3,0), (0,4).
    // With rot=0 at (2,0)? No, let's place L2_B at (6, 4) rot=180 -> (6,4), (3,4), (6,0)? That overlaps!
    // Let's check exact coordinates:
    // L2_A at (2, 4) rot=0 -> x:[2..6], z:[4..7] (width 4 along X, depth 3 along Z).
    // L2_B at (2, 4) rot=90 -> transformPoint: (gx + lz, gz - lx):
    //   (0,0)->(2,4), (3,0)->(2,1), (0,4)->(6,4).
    //   Legs: x:[2..6] at z=4 (len 4, flush with L2_A's top edge!) and z:[1..4] at x=2 (len 3)!
    //   Hypotenuse: (2,1) to (6,4), len 5! Completely avoids pillar at (6,4)-(8,6)!
    suggestedPlacements: [
      { moduleId: 'L2_A', gx: 2, gz: 4, rot: 0 },
      { moduleId: 'L2_B', gx: 2, gz: 4, rot: 90 },
    ],
    patienceSeconds: 260,
  },
  {
    id: 3,
    name: 'Twin-Pillar Atoll',
    clientName: 'Director Sofia Patel',
    brief: 'Weave three prism sections between two structural columns. Watch both hidden internal seams!',
    gridWidth: 12,
    gridDepth: 10,
    pillars: [
      { gx: 2, gz: 2, width: 2, depth: 2, height: 3.8 },
      { gx: 8, gz: 6, width: 2, depth: 2, height: 3.8 },
    ],
    modules: [
      {
        id: 'L3_A',
        label: 'North Channel',
        kind: 'rect',
        width: 4,
        depth: 2,
        height: 3,
        accentColor: '#38bdf8',
      },
      {
        id: 'L3_B',
        label: 'Central Atoll',
        kind: 'rect',
        width: 4,
        depth: 3,
        height: 3,
        accentColor: '#22d3ee',
      },
      {
        id: 'L3_C',
        label: 'East Reef Fin',
        kind: 'tri',
        width: 3,
        depth: 4,
        height: 3,
        accentColor: '#34d399',
      },
    ],
    // L3_A at (4, 2) rot=0 -> x:[4..8], z:[2..4] (clear of pillar at (2,2)-(4,4))
    // L3_B at (4, 4) rot=0 -> x:[4..8], z:[4..7] (welds to L3_A along x:[4..8], z=4 -> 4x3 = 12 m²)
    // L3_C at (8, 2) rot=0 -> (8,2), (11,2), (8,6) -> welds to L3_A (z:[2..4]) AND L3_B (z:[4..6]) along x=8!
    //   Clear of pillar at (8,6)-(10,8)! Total welded seams along x=8: 2x3 + 2x3 = 12 m²!
    suggestedPlacements: [
      { moduleId: 'L3_A', gx: 4, gz: 2, rot: 0 },
      { moduleId: 'L3_B', gx: 4, gz: 4, rot: 0 },
      { moduleId: 'L3_C', gx: 8, gz: 2, rot: 0 },
    ],
    patienceSeconds: 300,
  },
  {
    id: 4,
    name: 'Stepped Kelp Terrace',
    clientName: 'Marine Biologist Kai Lin',
    brief: 'Notice the different tank heights! A shorter welded section leaves an exposed upper glass strip.',
    gridWidth: 12,
    gridDepth: 10,
    pillars: [
      { gx: 2, gz: 5, width: 2, depth: 2, height: 3.8 },
      { gx: 8, gz: 2, width: 2, depth: 2, height: 3.8 },
    ],
    modules: [
      {
        id: 'L4_A',
        label: 'Deep Kelp Tower',
        kind: 'rect',
        width: 4,
        depth: 3,
        height: 3,
        accentColor: '#0ea5e9',
      },
      {
        id: 'L4_B',
        label: 'Shallow Coral Shelf',
        kind: 'rect',
        width: 4,
        depth: 2,
        height: 2,
        accentColor: '#22d3ee',
      },
      {
        id: 'L4_C',
        label: 'Sunlit Wedge',
        kind: 'tri',
        width: 3,
        depth: 4,
        height: 2,
        accentColor: '#34d399',
      },
    ],
    // L4_A at (4, 2) rot=0 -> x:[4..8], z:[2..5], h=3 (clear of pillar (8,2)-(10,4) and (2,5)-(4,7))
    // L4_B at (4, 5) rot=0 -> x:[4..8], z:[5..7], h=2 (welds to L4_A along x:[4..8], z=5, minH=2 => 8 m²)
    // L4_C at (8, 7) rot=270 -> transformPoint (gx - lz, gz + lx):
    //   wait rot=270: (0,0)->(8,7), (3,0)->(8,10), (0,4)->(4,7).
    //   No, let's put L4_C at (8, 4) rot=0 -> (8,4),(11,4),(8,8)?
    //   Check: x:[8..11], z:[4..8]. Pillar is at (8,2)-(10,4) -> touches z=4, no overlap!
    //   And along x=8, z:[4..5] touches L4_A (1m * min(3,2) = 2m²), z:[5..7] touches L4_B (2m * 2 = 4m²).
    //   Let's make it even cleaner: L4_C at (4, 7) rot=270? No, rot=0 at (8, 4) touches x=8 cleanly!
    //   Even cleaner: L4_C at (8, 5) rot=90? Wait: rot=90 at (4, 2) -> (4,2), (4,-1) out.
    //   What about L4_C at (8, 4) rot=0: vertices (8,4), (11,4), (8,8). All inside 12x10!
    //   Edges: (8,4)-(8,8) length 4 along x=8 -> overlaps L4_A on z:[4..5] (1m) and L4_B on z:[5..7] (2m).
    //   Let's verify: 1m * 2m = 2 m² and 2m * 2m = 4 m² — both exact integers!
    suggestedPlacements: [
      { moduleId: 'L4_A', gx: 4, gz: 2, rot: 0 },
      { moduleId: 'L4_B', gx: 4, gz: 5, rot: 0 },
      { moduleId: 'L4_C', gx: 8, gz: 4, rot: 0 },
    ],
    patienceSeconds: 320,
  },
  {
    id: 5,
    name: 'Grand Oceanarium',
    clientName: 'Chief Architect Elena Brooks',
    brief: 'Our flagship 4-section composite exhibit weaving around three structural pillars. Use X-Ray to audit every welded wall!',
    gridWidth: 14,
    gridDepth: 10,
    pillars: [
      { gx: 2, gz: 2, width: 2, depth: 2, height: 4.0 },
      { gx: 10, gz: 2, width: 2, depth: 2, height: 4.0 },
      { gx: 6, gz: 7, width: 2, depth: 2, height: 4.0 },
    ],
    modules: [
      {
        id: 'L5_A',
        label: 'West Sanctuary',
        kind: 'rect',
        width: 3,
        depth: 3,
        height: 3,
        accentColor: '#0ea5e9',
      },
      {
        id: 'L5_B',
        label: 'East Sanctuary',
        kind: 'rect',
        width: 3,
        depth: 3,
        height: 2,
        accentColor: '#22d3ee',
      },
      {
        id: 'L5_C',
        label: 'West Reef Wing',
        kind: 'tri',
        width: 3,
        depth: 4,
        height: 3,
        accentColor: '#34d399',
      },
      {
        id: 'L5_D',
        label: 'East Reef Wing',
        kind: 'tri',
        width: 3,
        depth: 4,
        height: 2,
        accentColor: '#2dd4bf',
      },
    ],
    // L5_A at (4, 3) -> x:[4..7], z:[3..6], h=3
    // L5_B at (7, 3) -> x:[7..10], z:[3..6], h=2 (welds to L5_A along x=7, z:[3..6], h=2 => 6 m²)
    // L5_C at (4, 8) rot=180 -> transform (gx - lx, gz - lz): (4,8), (1,8), (4,4)
    //   Edges: (4,4)-(4,8) along x=4 overlaps L5_A on z:[4..6] (len 2, h=3 => 6 m²). Clear of pillar (2,2)-(4,4) & (6,7)-(8,9)!
    // L5_D at (10, 4) rot=0 -> (10,4), (13,4), (10,8)
    //   Edges: (10,4)-(10,8) along x=10 overlaps L5_B on z:[4..6] (len 2, h=2 => 4 m²). Clear of pillar (10,2)-(12,4) & (6,7)-(8,9)!
    suggestedPlacements: [
      { moduleId: 'L5_A', gx: 4, gz: 3, rot: 0 },
      { moduleId: 'L5_B', gx: 7, gz: 3, rot: 0 },
      { moduleId: 'L5_C', gx: 4, gz: 8, rot: 180 },
      { moduleId: 'L5_D', gx: 10, gz: 4, rot: 0 },
    ],
    patienceSeconds: 360,
  },
];
