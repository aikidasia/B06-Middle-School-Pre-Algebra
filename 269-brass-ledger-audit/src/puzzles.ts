import type {
  AuditTicket,
  InterestTargetType,
  PercentErrorTicket,
  RankInfo,
  ShiftMode,
  SimpleInterestTicket,
} from './types';

export const PRINCIPAL_STEPS = [100, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000];
export const RATE_STEPS = [2, 3, 4, 5, 6, 8, 10, 12];
export const TIME_YEAR_STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 9, 12];

export const RANKS: RankInfo[] = [
  { day: 1, title: 'Junior Auditor', quota: 4, shiftSeconds: 135 },
  { day: 2, title: 'Senior Teller', quota: 5, shiftSeconds: 150 },
  { day: 3, title: 'Vault Examiner', quota: 6, shiftSeconds: 165 },
  { day: 4, title: 'Chief Auditor', quota: 6, shiftSeconds: 165 },
  { day: 5, title: 'Master Comptroller', quota: 7, shiftSeconds: 180 },
];

export function getRankForDay(day: number): RankInfo {
  const idx = Math.max(0, Math.min(day - 1, RANKS.length - 1));
  const base = RANKS[idx];
  if (day <= RANKS.length) return base;
  return {
    day,
    title: 'Master Comptroller',
    quota: 7,
    shiftSeconds: 180,
  };
}

export function getNextRankTitle(day: number): string {
  const next = getRankForDay(day + 1);
  return next.title;
}

export const LECTURE_LINES = [
  "\"Five o'clock already, Junior! The civic vault ledgers must balance before the brass bell rings. Check your month-to-year conversions and try today's shift again—no mark on your record!\"",
  "\"Closing time! Remember: 6 months is 0.5 years, and percent error always divides by the Actual vault figure. Dust off your brass dials and give it another go!\"",
  "\"The brass clock waits for no banker! Take a steady breath, read whether the certificate asks for Interest or Total Balance, and re-open today's shift.\"",
];

export const PROMOTION_LINES = [
  "\"Splendid ledger work! Every savings certificate and vault check balanced to the penny before closing time.\"",
  "\"Crisp arithmetic and steady brass dials! The Civic Credit Union Board is proud to advance your standing.\"",
  "\"Not a single misplaced decimal in the vault! You've earned your golden seal and a well-deserved promotion.\"",
];

interface InterestTemplate {
  badge: string;
  title: string;
  promptInterest: string;
  promptTotal: string;
}

const INTEREST_TEMPLATES: InterestTemplate[] = [
  {
    badge: 'SAVINGS CERTIFICATE',
    title: 'Youth Savings Certificate',
    promptInterest: 'A young saver opens a civic certificate. Dial P, r, and t (in years) to find the Simple Interest earned.',
    promptTotal: 'A youth certificate reaches maturity. Dial P, r, and t (in years) and stamp the Total Balance (P + I).',
  },
  {
    badge: 'MICRO-LOAN LEDGER',
    title: 'Neighborhood Micro-Loan',
    promptInterest: 'A local bakery takes a short-term civic micro-loan. Calculate the exact Simple Interest owed.',
    promptTotal: 'A corner bookshop repays its micro-loan in full. Compute the Total Repayment (P + I).',
  },
  {
    badge: 'CIVIC BOND',
    title: 'Library Expansion Bond',
    promptInterest: 'A community member invests in a municipal bond. Determine the Simple Interest accrued.',
    promptTotal: 'The civic library bond matures today. Stamp the Total Payout (P + I) on the ledger.',
  },
];

interface TimeSpec {
  years: number;
  display: string;
  isMonths: boolean;
  rawMonths?: number;
  minDay: number;
}

const TIME_SPECS: TimeSpec[] = [
  { years: 1, display: '1 year', isMonths: false, minDay: 1 },
  { years: 2, display: '2 years', isMonths: false, minDay: 1 },
  { years: 3, display: '3 years', isMonths: false, minDay: 1 },
  { years: 0.5, display: '6 months', isMonths: true, rawMonths: 6, minDay: 1 },
  { years: 1.5, display: '18 months', isMonths: true, rawMonths: 18, minDay: 1 },
  { years: 0.25, display: '3 months', isMonths: true, rawMonths: 3, minDay: 2 },
  { years: 0.75, display: '9 months', isMonths: true, rawMonths: 9, minDay: 2 },
  { years: 2.5, display: '30 months', isMonths: true, rawMonths: 30, minDay: 2 },
  { years: 4, display: '4 years', isMonths: false, minDay: 2 },
  { years: 5, display: '5 years', isMonths: false, minDay: 3 },
];

interface ErrorScenario {
  title: string;
  prompt: string;
  unit: string;
  actual: number;
  estimate: number;
  errorPct: number;
  minDay: number;
}

// Carefully curated Grade 7 exact percent error problems (clean terminating percentages, 0.5% increments)
const ERROR_SCENARIOS: ErrorScenario[] = [
  { title: 'Gold Coin Tray Audit', prompt: 'Compare the teller estimate against the actual vault coin count.', unit: 'coins', actual: 50, estimate: 45, errorPct: 10, minDay: 1 },
  { title: 'Daily Deposit Forecast', prompt: 'Audit the branch manager estimate against actual closing deposits.', unit: '$', actual: 200, estimate: 190, errorPct: 5, minDay: 1 },
  { title: 'Youth Vault Yield Check', prompt: 'Find the percent error between the projected and actual vault yield.', unit: '$', actual: 500, estimate: 480, errorPct: 4, minDay: 1 },
  { title: 'Silver Roll Inventory', prompt: 'Verify the percent error in this morning coin roll estimate.', unit: 'coins', actual: 40, estimate: 46, errorPct: 15, minDay: 1 },
  { title: 'Bond Reserve Audit', prompt: 'Audit the estimated bond reserve against the actual counted reserve.', unit: '$', actual: 250, estimate: 220, errorPct: 12, minDay: 1 },
  { title: 'Branch Cash Drawer Check', prompt: 'Compute the percent error between estimated and actual drawer cash.', unit: '$', actual: 400, estimate: 432, errorPct: 8, minDay: 2 },
  { title: 'Micro-Loan Collection Audit', prompt: 'Check the percent error of the weekly repayment forecast.', unit: '$', actual: 800, estimate: 700, errorPct: 12.5, minDay: 2 },
  { title: 'Vault Bullion Weigh-In', prompt: 'Calculate the percent error between estimated and actual gold coins.', unit: 'coins', actual: 80, estimate: 64, errorPct: 20, minDay: 2 },
  { title: 'Quarterly Dividend Audit', prompt: 'Determine the percent error in the quarterly dividend estimate.', unit: '$', actual: 160, estimate: 156, errorPct: 2.5, minDay: 3 },
  { title: 'Civic Treasury Count', prompt: 'Audit the estimated treasury balance against the verified actual balance.', unit: '$', actual: 320, estimate: 400, errorPct: 25, minDay: 3 },
  { title: 'Savings Club Tally', prompt: 'Compute the percent error in the student savings club estimate.', unit: '$', actual: 120, estimate: 111, errorPct: 7.5, minDay: 3 },
  { title: 'Safe Deposit Fee Audit', prompt: 'Calculate the percent error for the monthly vault fee projection.', unit: '$', actual: 200, estimate: 235, errorPct: 17.5, minDay: 2 },
];

let ticketSeq = 101;

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function roundMoney(val: number): number {
  return Math.round(val * 100) / 100;
}

export function formatMoney(val: number): string {
  const rounded = roundMoney(val);
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  return isWhole ? `$${Math.round(rounded).toLocaleString('en-US')}` : `$${rounded.toFixed(2)}`;
}

export function formatUnitVal(val: number, unit: string): string {
  if (unit === '$') return formatMoney(val);
  return `${val} ${unit}`;
}

export function generateSimpleInterestTicket(day: number, forceMonths?: boolean): SimpleInterestTicket {
  const eligibleTimes = TIME_SPECS.filter((t) => t.minDay <= day && (forceMonths ? t.isMonths : true));
  const timeSpec = pickRandom(eligibleTimes.length > 0 ? eligibleTimes : TIME_SPECS.slice(0, 4));

  // Pick Principal & Rate so I = P * (r/100) * t is clean (exact integer or .50)
  const principalPool = day === 1 ? [100, 200, 400, 500, 600, 800, 1000] : PRINCIPAL_STEPS;
  const ratePool = day === 1 ? [2, 4, 5, 6, 8, 10] : RATE_STEPS;

  let principal = 400;
  let ratePct = 5;
  for (let tries = 0; tries < 25; tries++) {
    const p = pickRandom(principalPool);
    const r = pickRandom(ratePool);
    const interest = p * (r / 100) * timeSpec.years;
    // Keep interest clean (whole dollars or half dollars)
    if (Math.abs(interest * 2 - Math.round(interest * 2)) < 0.0001 && interest >= 2) {
      principal = p;
      ratePct = r;
      break;
    }
  }

  const expectedInterest = roundMoney(principal * (ratePct / 100) * timeSpec.years);
  const targetType: InterestTargetType =
    day === 1 ? 'interest' : Math.random() < 0.42 ? 'total' : 'interest';
  const expectedAnswer = targetType === 'total' ? roundMoney(principal + expectedInterest) : expectedInterest;
  const tpl = pickRandom(INTEREST_TEMPLATES);

  const id = `#CV-${ticketSeq++}`;
  return {
    kind: 'interest',
    id,
    badge: tpl.badge,
    title: tpl.title,
    prompt: targetType === 'total' ? tpl.promptTotal : tpl.promptInterest,
    principal,
    ratePct,
    timeYears: timeSpec.years,
    timeDisplay: timeSpec.display,
    isMonths: timeSpec.isMonths,
    rawMonths: timeSpec.rawMonths,
    targetType,
    expectedInterest,
    expectedAnswer,
  };
}

export function generatePercentErrorTicket(day: number): PercentErrorTicket {
  const eligible = ERROR_SCENARIOS.filter((s) => s.minDay <= day);
  const s = pickRandom(eligible.length > 0 ? eligible : ERROR_SCENARIOS.slice(0, 5));
  const id = `#VA-${ticketSeq++}`;
  return {
    kind: 'error',
    id,
    badge: 'VAULT AUDIT CHECK',
    title: s.title,
    prompt: s.prompt,
    itemUnit: s.unit,
    estimate: s.estimate,
    actual: s.actual,
    expectedErrorPct: s.errorPct,
  };
}

export function buildShiftQueue(day: number, mode: ShiftMode, quota: number): AuditTicket[] {
  const queue: AuditTicket[] = [];
  for (let i = 0; i < quota + 2; i++) {
    if (mode === 'interest') {
      queue.push(generateSimpleInterestTicket(day, i % 2 === 1));
    } else if (mode === 'error') {
      queue.push(generatePercentErrorTicket(day));
    } else {
      // Mixed daily shift: alternate smoothly, ensuring months conversion appears early and percent error appears every 3rd ticket
      if (i % 3 === 2) {
        queue.push(generatePercentErrorTicket(day));
      } else {
        queue.push(generateSimpleInterestTicket(day, i % 3 === 1));
      }
    }
  }
  return queue;
}
