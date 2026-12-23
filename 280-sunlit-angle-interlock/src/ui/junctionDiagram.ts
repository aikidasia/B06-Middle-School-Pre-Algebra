import type { AngleProblem } from '../types';

const DEG = Math.PI / 180;

function polar(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  // SVG angle: 0° = right, counter-clockwise upward (standard math protractor orientation)
  const rad = -angleDeg * DEG;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const p1 = polar(cx, cy, r, startDeg);
  const p2 = polar(cx, cy, r, endDeg);
  const delta = Math.abs(endDeg - startDeg);
  const largeArc = delta > 180 ? 1 : 0;
  // Counter-clockwise in math coords corresponds to sweep-flag = 0 in SVG (y down)
  const sweep = endDeg > startDeg ? 0 : 1;
  return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} ${sweep} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}

function wedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const p1 = polar(cx, cy, r, startDeg);
  const p2 = polar(cx, cy, r, endDeg);
  const delta = Math.abs(endDeg - startDeg);
  const largeArc = delta > 180 ? 1 : 0;
  const sweep = endDeg > startDeg ? 0 : 1;
  return `M ${cx} ${cy} L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} ${sweep} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} Z`;
}

function labelBadge(
  x: number,
  y: number,
  text: string,
  isTarget: boolean,
  accentHex: string
): string {
  const w = Math.max(66, text.length * 9.2 + 16);
  const h = 24;
  const rx = x - w / 2;
  const ry = y - h / 2;
  const stroke = isTarget ? '#ffd97d' : accentHex;
  const fill = isTarget ? 'rgba(54, 37, 12, 0.96)' : 'rgba(18, 15, 12, 0.92)';
  const textColor = isTarget ? '#ffe8a3' : '#f5e8cc';
  return `
    <g>
      <rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="6"
            fill="${fill}" stroke="${stroke}" stroke-width="${isTarget ? 2 : 1.3}" />
      <text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle"
            font-family="SpaceMono, monospace" font-size="12.5" font-weight="700" fill="${textColor}">${text}</text>
    </g>
  `;
}

/**
 * Renders a crisp, true-to-scale SVG architectural diagram of the steel rib junction.
 */
export function renderJunctionDiagram(
  svg: SVGSVGElement,
  problem: AngleProblem,
  paneColorHex: string,
  paneAccentHex: string
): void {
  const W = 360;
  const H = 175;
  const targetIsA = problem.targetSlot === 'A';

  let content = `
    <defs>
      <radialGradient id="diag-glow" cx="50%" cy="55%" r="55%">
        <stop offset="0%" stop-color="${paneColorHex}" stop-opacity="0.28" />
        <stop offset="100%" stop-color="#0f0c09" stop-opacity="0" />
      </radialGradient>
      <filter id="amber-bloom" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.5" result="b" />
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#diag-glow)" />
  `;

  if (problem.rule === 'vertical') {
    const cx = 180;
    const cy = 92;
    const rayLen = 84;
    // Two intersecting straight steel ribs centered at (cx, cy)
    // Angle A sits on the right/left opposite pair, centered around 0° and 180°
    const half = Math.max(24, Math.min(64, problem.angleA / 2));
    const aStart = -half;
    const aEnd = half;
    const bStart = 180 - half;
    const bEnd = 180 + half;

    // Translucent glass sectors
    content += `<path d="${wedgePath(cx, cy, 58, aStart, aEnd)}" fill="${targetIsA ? '#f5a623' : paneColorHex}" fill-opacity="${targetIsA ? 0.34 : 0.22}" />`;
    content += `<path d="${wedgePath(cx, cy, 58, bStart, bEnd)}" fill="${!targetIsA ? '#f5a623' : paneColorHex}" fill-opacity="${!targetIsA ? 0.34 : 0.22}" />`;

    // Double opposite arcs
    content += `<path d="${arcPath(cx, cy, 34, aStart, aEnd)}" fill="none" stroke="${targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="${targetIsA ? 3 : 2}" />`;
    content += `<path d="${arcPath(cx, cy, 39, aStart, aEnd)}" fill="none" stroke="${targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="1.3" stroke-opacity="0.7" />`;
    content += `<path d="${arcPath(cx, cy, 34, bStart, bEnd)}" fill="none" stroke="${!targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="${!targetIsA ? 3 : 2}" />`;
    content += `<path d="${arcPath(cx, cy, 39, bStart, bEnd)}" fill="none" stroke="${!targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="1.3" stroke-opacity="0.7" />`;

    // Two straight intersecting black steel ribs
    const p1a = polar(cx, cy, rayLen, aStart);
    const p1b = polar(cx, cy, rayLen, aStart + 180);
    const p2a = polar(cx, cy, rayLen, aEnd);
    const p2b = polar(cx, cy, rayLen, aEnd + 180);

    content += `
      <line x1="${p1a.x.toFixed(1)}" y1="${p1a.y.toFixed(1)}" x2="${p1b.x.toFixed(1)}" y2="${p1b.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
      <line x1="${p1a.x.toFixed(1)}" y1="${p1a.y.toFixed(1)}" x2="${p1b.x.toFixed(1)}" y2="${p1b.y.toFixed(1)}" stroke="#6e6559" stroke-width="2" stroke-linecap="round" />
      <line x1="${p2a.x.toFixed(1)}" y1="${p2a.y.toFixed(1)}" x2="${p2b.x.toFixed(1)}" y2="${p2b.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
      <line x1="${p2a.x.toFixed(1)}" y1="${p2a.y.toFixed(1)}" x2="${p2b.x.toFixed(1)}" y2="${p2b.y.toFixed(1)}" stroke="#6e6559" stroke-width="2" stroke-linecap="round" />
      <circle cx="${cx}" cy="${cy}" r="7" fill="#1c1610" stroke="#e6b85c" stroke-width="2" />
    `;

    // Labels left and right
    content += labelBadge(cx + 108, cy, problem.exprA.text, targetIsA, paneAccentHex);
    content += labelBadge(cx - 108, cy, problem.exprB.text, !targetIsA, paneAccentHex);
  } else if (problem.rule === 'complementary') {
    const cx = 135;
    const cy = 144;
    const rayLen = 112;
    const splitDeg = problem.angleA; // 0 -> splitDeg is A, splitDeg -> 90 is B

    // Wedges
    content += `<path d="${wedgePath(cx, cy, 78, 0, splitDeg)}" fill="${targetIsA ? '#f5a623' : paneColorHex}" fill-opacity="${targetIsA ? 0.34 : 0.2}" />`;
    content += `<path d="${wedgePath(cx, cy, 78, splitDeg, 90)}" fill="${!targetIsA ? '#f5a623' : paneColorHex}" fill-opacity="${!targetIsA ? 0.34 : 0.2}" />`;

    // Right angle square marker
    content += `<path d="M ${cx + 18} ${cy} L ${cx + 18} ${cy - 18} L ${cx} ${cy - 18}" fill="none" stroke="#ffe194" stroke-width="2" />`;

    // Arcs
    content += `<path d="${arcPath(cx, cy, 46, 0, splitDeg)}" fill="none" stroke="${targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="${targetIsA ? 3 : 2}" />`;
    content += `<path d="${arcPath(cx, cy, 56, splitDeg, 90)}" fill="none" stroke="${!targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="${!targetIsA ? 3 : 2}" />`;

    // Three ribs: 0°, splitDeg, 90°
    for (const deg of [0, splitDeg, 90]) {
      const p = polar(cx, cy, rayLen, deg);
      content += `
        <line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
        <line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#6e6559" stroke-width="2" stroke-linecap="round" />
      `;
    }
    content += `<circle cx="${cx}" cy="${cy}" r="7" fill="#1c1610" stroke="#e6b85c" stroke-width="2" />`;

    // Labels cleanly positioned outside
    const midA = splitDeg / 2;
    const midB = splitDeg + (90 - splitDeg) / 2;
    const posA = polar(cx, cy, 102, Math.max(12, midA));
    const posB = polar(cx, cy, 102, Math.min(78, midB));
    content += labelBadge(Math.min(308, posA.x + 26), Math.min(156, posA.y), problem.exprA.text, targetIsA, paneAccentHex);
    content += labelBadge(Math.max(70, posB.x - 10), Math.max(24, posB.y - 8), problem.exprB.text, !targetIsA, paneAccentHex);
  } else if (problem.rule === 'supplementary') {
    const cx = 180;
    const cy = 140;
    const rayLen = 112;
    const splitDeg = problem.angleA; // 0 -> splitDeg is A (right), splitDeg -> 180 is B (left)

    content += `<path d="${wedgePath(cx, cy, 74, 0, splitDeg)}" fill="${targetIsA ? '#f5a623' : paneColorHex}" fill-opacity="${targetIsA ? 0.34 : 0.2}" />`;
    content += `<path d="${wedgePath(cx, cy, 74, splitDeg, 180)}" fill="${!targetIsA ? '#f5a623' : paneColorHex}" fill-opacity="${!targetIsA ? 0.34 : 0.2}" />`;

    // Straight rib glow underline
    content += `<line x1="${cx - rayLen}" y1="${cy}" x2="${cx + rayLen}" y2="${cy}" stroke="#e6b85c" stroke-opacity="0.35" stroke-width="11" stroke-linecap="round" />`;

    content += `<path d="${arcPath(cx, cy, 42, 0, splitDeg)}" fill="none" stroke="${targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="${targetIsA ? 3 : 2}" />`;
    content += `<path d="${arcPath(cx, cy, 50, splitDeg, 180)}" fill="none" stroke="${!targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="${!targetIsA ? 3 : 2}" />`;

    // Ribs: 0°, 180°, splitDeg
    const pSplit = polar(cx, cy, rayLen, splitDeg);
    content += `
      <line x1="${cx - rayLen}" y1="${cy}" x2="${cx + rayLen}" y2="${cy}" stroke="#090807" stroke-width="7.5" stroke-linecap="round" />
      <line x1="${cx - rayLen}" y1="${cy}" x2="${cx + rayLen}" y2="${cy}" stroke="#756b5e" stroke-width="2" stroke-linecap="round" />
      <line x1="${cx}" y1="${cy}" x2="${pSplit.x.toFixed(1)}" y2="${pSplit.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
      <line x1="${cx}" y1="${cy}" x2="${pSplit.x.toFixed(1)}" y2="${pSplit.y.toFixed(1)}" stroke="#756b5e" stroke-width="2" stroke-linecap="round" />
      <circle cx="${cx}" cy="${cy}" r="7" fill="#1c1610" stroke="#e6b85c" stroke-width="2" />
    `;

    const posA = polar(cx, cy, 94, Math.max(18, splitDeg / 2));
    const posB = polar(cx, cy, 94, Math.min(162, splitDeg + (180 - splitDeg) / 2));
    content += labelBadge(Math.min(308, posA.x + 12), Math.max(26, posA.y - 6), problem.exprA.text, targetIsA, paneAccentHex);
    content += labelBadge(Math.max(54, posB.x - 12), Math.max(26, posB.y - 6), problem.exprB.text, !targetIsA, paneAccentHex);
  } else {
    // Adjacent known total span T
    const cx = 180;
    const cy = 145;
    const rayLen = 104;
    const total = problem.totalDegrees ?? 120;
    const baseStart = (180 - total) / 2;
    const splitDeg = baseStart + problem.angleA;
    const baseEnd = baseStart + total;

    content += `<path d="${wedgePath(cx, cy, 70, baseStart, splitDeg)}" fill="${targetIsA ? '#f5a623' : paneColorHex}" fill-opacity="${targetIsA ? 0.34 : 0.2}" />`;
    content += `<path d="${wedgePath(cx, cy, 70, splitDeg, baseEnd)}" fill="${!targetIsA ? '#f5a623' : paneColorHex}" fill-opacity="${!targetIsA ? 0.34 : 0.2}" />`;

    // Outer total bracket arc
    content += `<path d="${arcPath(cx, cy, 88, baseStart, baseEnd)}" fill="none" stroke="#ffd97d" stroke-width="2" stroke-dasharray="5 3" />`;
    content += `
      <rect x="${cx - 46}" y="10" width="92" height="22" rx="6" fill="rgba(42,30,12,0.95)" stroke="#e6b85c" stroke-width="1.3" />
      <text x="${cx}" y="25" text-anchor="middle" font-family="SpaceMono, monospace" font-size="12" font-weight="700" fill="#ffe6a3">Total: ${total}°</text>
    `;

    content += `<path d="${arcPath(cx, cy, 42, baseStart, splitDeg)}" fill="none" stroke="${targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="${targetIsA ? 3 : 2}" />`;
    content += `<path d="${arcPath(cx, cy, 50, splitDeg, baseEnd)}" fill="none" stroke="${!targetIsA ? '#ffd97d' : paneAccentHex}" stroke-width="${!targetIsA ? 3 : 2}" />`;

    for (const deg of [baseStart, splitDeg, baseEnd]) {
      const p = polar(cx, cy, rayLen, deg);
      content += `
        <line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
        <line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#756b5e" stroke-width="2" stroke-linecap="round" />
      `;
    }
    content += `<circle cx="${cx}" cy="${cy}" r="7" fill="#1c1610" stroke="#e6b85c" stroke-width="2" />`;

    const posA = polar(cx, cy, 78, baseStart + problem.angleA / 2);
    const posB = polar(cx, cy, 78, splitDeg + problem.angleB / 2);
    content += labelBadge(Math.min(308, posA.x + 28), Math.min(152, posA.y + 8), problem.exprA.text, targetIsA, paneAccentHex);
    content += labelBadge(Math.max(54, posB.x - 28), Math.min(152, posB.y + 8), problem.exprB.text, !targetIsA, paneAccentHex);
  }

  // Target callout legend at bottom-left
  const targetExpr = targetIsA ? problem.exprA.text : problem.exprB.text;
  content += `
    <text x="10" y="${H - 6}" font-family="Spectral, serif" font-size="11.5" font-weight="700" fill="#ffd984">
      Target Lock: ${targetExpr}
    </text>
  `;

  svg.innerHTML = content;
}
