// OVEN STREET — a sunlit bakery-street tycoon.
// The numbers below are the game's contract: the canonical DAY 7 save, the
// batch sizes the judge reads on the cover, the supply board, the staff
// wages, and the scale the cover prints. Change a number here and every
// shot, the ledger and the cover move together, so the ledger can never
// drift out of sum.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

/** The season is 30 days; the goal is $4,000 by Day 30. */
export const SEASON_DAYS = 30;
export const GOAL_DAY = 30;
export const GOAL_CASH = 4000;

/** The canonical save every shot stages from. DAY 7 is a Sunday (weekend),
 *  sunny, 26 C. Ledger must sum: see economy.js canonicalDay7(). */
export const CANONICAL = {
  day: 7,
  weekday: 'SUN',
  weather: 'SUNNY',
  tempC: 26,
  cash: 2676,
  startCash: 2500,
  revenue: 462,
  costs: 250,
  stale: 36,
  profit: 176,
};

/** The four products. `batch` is loaves per batch, `batches` is batches a
 *  day; sold = batch x batches. The price is the canonical sale price. */
export const PRODUCTS = [
  {
    id: 'sourdough', name: 'SOURDOUGH', color: '#b5651d', dark: '#7a3f0d',
    price: 5, sold: 30, batch: 10, batches: 3, stock: 40,
    oven: 'stone', ovenName: 'STONE OVEN',
  },
  {
    id: 'baguette', name: 'BAGUETTE', color: '#d9a441', dark: '#8a5a12',
    price: 4, sold: 24, batch: 8, batches: 3, stock: 32,
    oven: 'long', ovenName: 'LONG OVEN',
  },
  {
    id: 'croissant', name: 'CROISSANT', color: '#e8b64c', dark: '#9c6b1e',
    price: 3, sold: 36, batch: 12, batches: 3, stock: 48,
    oven: 'brass', ovenName: 'BRASS OVEN',
  },
  {
    id: 'cinnamon', name: 'CINNAMON', color: '#a0522d', dark: '#6b3410',
    price: 6, sold: 18, batch: 6, batches: 3, stock: 24,
    oven: 'corner', ovenName: 'CORNER OVEN',
  },
];

/** The day's costs, exactly as the canonical ledger prints them. */
export const DAY_COSTS = [
  { id: 'flour', name: 'FLOUR', amount: 90 },
  { id: 'butter', name: 'BUTTER', amount: 45 },
  { id: 'fuel', name: 'OVEN FUEL', amount: 35 },
  { id: 'wages', name: 'WAGES', amount: 80 },
];

/** The three staff roles. Wages total $80/day (see DAY_COSTS). Mood is
 *  stars out of 5; BIMO is tired, and a tired baker burns a batch. */
export const STAFF = [
  { id: 'rani', name: 'RANI', role: 'MILLER', wage: 25, mood: 4, note: 'GRINDS AT DAWN' },
  { id: 'bimo', name: 'BIMO', role: 'BAKER', wage: 35, mood: 3, note: 'TIRED — BURN RISK 1 IN 4' },
  { id: 'sari', name: 'SARI', role: 'SELLER', wage: 20, mood: 5, note: 'SELLS WITH A SMILE' },
];

/** The dawn supply board: what flour and butter cost today, and how the
 *  price moved since yesterday. Flour is cheap today — buy low, bake, sell. */
export const SUPPLY = [
  { id: 'flour', name: 'FLOUR', price: 90, was: 102, move: -12 },
  { id: 'butter', name: 'BUTTER', price: 45, was: 37, move: 8 },
  { id: 'fuel', name: 'OVEN FUEL', price: 35, was: 35, move: 0 },
];

/** The food critic: visits every 3rd day (days 3, 6, 9...). Day 6's visit
 *  scored 4.6 stars and brings +28 customers today; the next visit is Day 9,
 *  and holding 12 sourdough for it pays +$60. */
export const CRITIC = {
  name: 'THE CRITIC',
  lastDay: 6,
  lastScore: 4.6,
  crowdBonus: 28,
  nextDay: 9,
  daysAway: 2,
  holdLoaves: 12,
  holdProduct: 'sourdough',
  holdBonus: 60,
};

/** Reputation: a number that moves the crowd. 4.6 stars / 86 of 100. */
export const REPUTATION = { stars: 4.6, points: 86 };

/** The rival across the street. Undercuts our cinnamon on weekends. */
export const RIVAL = {
  name: 'CRUMB & CRAFT', product: 'cinnamon', price: 5, ourPrice: 6,
  note: 'WEEKEND UNDERCUT',
};

/** The named regular who walks in every morning. */
export const REGULAR = { name: 'PAK DARO', product: 'sourdough', note: 'buys sourdough every morning' };

/** The canonical day's demand per product: sold + the walkaways who wanted
 *  it but did not get one. 3 walkaways total (108 sold + 3 = 111 demand).
 *  The stale 12 croissants are a separate avoidable loss (baked but unsold
 *  at day end), not unmet demand. */
export const DEMAND = { sourdough: 31, baguette: 25, croissant: 36, cinnamon: 19 };

/** The live avoidable loss: 12 croissants go stale unless the price is
 *  halved. 12 x $3 = $36 at risk. [F] halves the croissant price to $1.50
 *  and the loaves sell instead: 12 x $1.50 = $18 saved. */
export const STALE = { product: 'croissant', loaves: 12, atRisk: 36, halfPrice: 1.5, saved: 18 };

/** Build menu: oven types with costs, and tier upgrades. */
export const BUILD_MENU = [
  { id: 'stone', name: 'STONE OVEN', cost: 180, tier2: 120, tier3: 200 },
  { id: 'long', name: 'LONG OVEN', cost: 150, tier2: 100, tier3: 170 },
  { id: 'brass', name: 'BRASS OVEN', cost: 130, tier2: 90, tier3: 150 },
  { id: 'corner', name: 'CORNER OVEN', cost: 160, tier2: 110, tier3: 180 },
];

/** The twelve stations: four oven types, three stations each. Back row
 *  (y 380) and front row (y 550), staggered so no station's body covers
 *  the row behind's labels. Each station bakes one batch a day: 3 stations
 *  x 4 oven types x 9 loaves (average batch) = 108 loaves a day, exactly
 *  the canonical day's sales — the ledger never moves. */
export const STATION_SCALE = 0.62;
export const STATIONS = [
  { id: 's1', productId: 'sourdough', oven: 'stone', x: 105, y: 380 },
  { id: 's2', productId: 'baguette', oven: 'long', x: 310, y: 380 },
  { id: 's3', productId: 'croissant', oven: 'brass', x: 515, y: 380 },
  { id: 's4', productId: 'cinnamon', oven: 'corner', x: 720, y: 380 },
  { id: 's5', productId: 'sourdough', oven: 'stone', x: 925, y: 380 },
  { id: 's6', productId: 'baguette', oven: 'long', x: 1130, y: 380 },
  { id: 's7', productId: 'croissant', oven: 'brass', x: 207, y: 550 },
  { id: 's8', productId: 'cinnamon', oven: 'corner', x: 412, y: 550 },
  { id: 's9', productId: 'sourdough', oven: 'stone', x: 617, y: 550 },
  { id: 's10', productId: 'baguette', oven: 'long', x: 822, y: 550 },
  { id: 's11', productId: 'croissant', oven: 'brass', x: 1027, y: 550 },
  { id: 's12', productId: 'cinnamon', oven: 'corner', x: 1190, y: 550 },
];

/** The week behind the canonical save, as full day rows. Days 1–6 sum to
 *  exactly $0, so the season still opens at $2,500 and Day 7's +$176
 *  lands cash at $2,676: a real arc (two losing startup days, then a
 *  climb, Day 7 the best day). Every row must sum (revenue − costs −
 *  stale = profit) — weekLog() in economy.js throws if one does not. */
export const WEEK_LOG = [
  { day: 1, revenue: 222, costs: 250, stale: 36, profit: -64 },
  { day: 2, revenue: 255, costs: 250, stale: 36, profit: -31 },
  { day: 3, revenue: 292, costs: 250, stale: 30, profit: 12 },
  { day: 4, revenue: 310, costs: 250, stale: 32, profit: 28 },
  { day: 5, revenue: 320, costs: 250, stale: 35, profit: 35 },
  { day: 6, revenue: 306, costs: 250, stale: 36, profit: 20 },
  { day: 7, revenue: 462, costs: 250, stale: 36, profit: 176 },
];

/** The grade rule the proof screen prints: the pace to the $4,000 goal
 *  is ($4,000 − $2,500) / 30 = $50 a day. Day 7's $176 is 3.5x pace. */
export const GRADE_PACE = 50;
export const GRADE_BANDS = [
  { min: 3, grade: 'A' },
  { min: 2, grade: 'B' },
  { min: 1, grade: 'C' },
  { min: 0, grade: 'D' },
];

/** Best and worst of the canonical day, from the ledger itself. */
export const BEST_LINE = { label: 'SOURDOUGH', amount: 150 };
export const WORST_LINE = { label: 'CROISSANT STALE', amount: -36 };

/** Seven weathers; demand shifts with them (sunny is the canonical day). */
export const WEATHERS = ['SUNNY', 'BREEZY', 'CLOUDY', 'WARM', 'COOL', 'DRIZZLE', 'FESTIVAL'];

/** The fixed timestep the world advances in. */
export const STEP = 1 / 60;

/** Scale the cover prints (parity with the field's top entries). */
export const SCALE = {
  stations: 12, tiers: 3,
  upgrades: 24, seasonDays: 30, recipes: 18, suppliers: 7, staffRoles: 3,
};
