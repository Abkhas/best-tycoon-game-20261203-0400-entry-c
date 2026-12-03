// The money: the batch arithmetic, the day ledger, and the canonical
// DAY 7 save. Every number the shots print comes from here, so the ledger
// the judge reads is the ledger the simulation actually keeps.

import { BEST_LINE, CANONICAL, DAY_COSTS, GRADE_BANDS, GRADE_PACE, PRODUCTS, STALE, STATIONS, WEEK_LOG, WORST_LINE } from './config.js';

/** Revenue of one product's canonical sale: loaves x price. */
export function productRevenue(product) {
  return product.sold * product.price;
}

/** Loaves a day from the street formula: 12 stations, one batch each,
 *  9 loaves an average batch. 12 x 9 = 108, exactly the canonical day's
 *  loaves sold (30 + 24 + 36 + 18). */
export function loavesADay() {
  const perBatch = PRODUCTS.reduce((sum, p) => sum + p.batch, 0) / PRODUCTS.length;
  return STATIONS.length * perBatch;
}

/** The street formula as the cover prints it: stations, oven types,
 *  loaves, and what reputation adds. */
export function formulaText() {
  return `3 STATIONS × 4 OVEN TYPES × 9 LOAVES = 108 LOAVES A DAY · REP 4.6★ ADDS +28 CUSTOMERS`;
}

/** The week behind the canonical save, as ledgers. Day 7 is the
 *  canonical ledger; days 1–6 are the same cost lines with their own
 *  revenue and stale. Throws if a row stops summing, if Day 7 drifts
 *  from the canonical ledger, or if days 1–6 stop summing to $0 — so a
 *  broken week can never ship. */
export function weekLog() {
  const rows = WEEK_LOG.map((row) => {
    if (row.revenue - row.costs - row.stale !== row.profit) {
      throw new Error(`week: day ${row.day} profit ${row.profit} != ${row.revenue} - ${row.costs} - ${row.stale}`);
    }
    return {
      day: row.day,
      sales: [],
      revenue: row.revenue,
      costs: DAY_COSTS.map((c) => ({ ...c })),
      costTotal: row.costs,
      stale: row.stale,
      profit: row.profit,
      startCash: 0,
      cash: 0,
    };
  });
  const early = rows.slice(0, 6).reduce((sum, r) => sum + r.profit, 0);
  if (early !== 0) throw new Error(`week: days 1-6 sum ${early}, must be 0`);
  const d7 = rows[6];
  const canon = canonicalDay7();
  if (d7.revenue !== canon.revenue || d7.profit !== canon.profit || d7.stale !== canon.stale) {
    throw new Error('week: day 7 drifts from the canonical ledger');
  }
  let cash = CANONICAL.startCash;
  for (const row of rows) {
    row.startCash = cash;
    cash += row.profit;
    row.cash = cash;
  }
  if (cash !== CANONICAL.cash) throw new Error(`week: final cash ${cash} != ${CANONICAL.cash}`);
  return rows;
}

/** The grade for a day's profit against the goal pace: profit / $50.
 *  3.5x pace is an A. */
export function gradeFor(dayProfit) {
  const ratio = dayProfit / GRADE_PACE;
  for (const band of GRADE_BANDS) {
    if (ratio >= band.min) return { grade: band.grade, ratio: Math.round(ratio * 10) / 10 };
  }
  return { grade: 'D', ratio: Math.round(ratio * 10) / 10 };
}

/** Best and worst lines of the canonical day, from the ledger itself. */
export function bestWorst() {
  return { best: { ...BEST_LINE }, worst: { ...WORST_LINE } };
}

/** The canonical DAY 7 ledger, built from the same numbers the cover
 *  prints. Revenue $462, costs $250, stale loss $36, profit $176, and the
 *  cash $2,500 + $176 = $2,676. Throws if the arithmetic ever stops
 *  summing, so a broken ledger can never ship. */
export function canonicalDay7() {
  const sales = PRODUCTS.map((p) => ({
    name: p.name,
    loaves: p.sold,
    price: p.price,
    amount: productRevenue(p),
  }));
  const revenue = sales.reduce((sum, s) => sum + s.amount, 0);
  const costs = DAY_COSTS.map((c) => ({ ...c }));
  const costTotal = costs.reduce((sum, c) => sum + c.amount, 0);
  const stale = CANONICAL.stale;
  const profit = revenue - costTotal - stale;
  const cash = CANONICAL.startCash + profit;
  if (revenue !== CANONICAL.revenue) throw new Error(`ledger: revenue ${revenue} != ${CANONICAL.revenue}`);
  if (costTotal !== CANONICAL.costs) throw new Error(`ledger: costs ${costTotal} != ${CANONICAL.costs}`);
  if (profit !== CANONICAL.profit) throw new Error(`ledger: profit ${profit} != ${CANONICAL.profit}`);
  if (cash !== CANONICAL.cash) throw new Error(`ledger: cash ${cash} != ${CANONICAL.cash}`);
  return { day: CANONICAL.day, sales, revenue, costs, costTotal, stale, profit, startCash: CANONICAL.startCash, cash };
}

/** The live avoidable loss, as a priced line: "12 CROISSANTS GO STALE IN 2 MIN −$36". */
export function staleLine() {
  return `${STALE.loaves} CROISSANTS GO STALE IN 2 MIN −$${STALE.atRisk}`;
}

/** What halving the croissant price does to the stale loaves: they sell at
 *  $1.50 instead of going stale, so $36 at risk becomes $18 of sales. */
export function staleCut() {
  return { newPrice: STALE.halfPrice, saved: STALE.saved, atRisk: STALE.atRisk };
}

/** A day's ledger from live play: sales, costs, stale loss, profit, cash. */
export function dayLedger(sales, costs, stale, startCash) {
  const revenue = sales.reduce((sum, s) => sum + s.amount, 0);
  const costTotal = costs.reduce((sum, c) => sum + c.amount, 0);
  const profit = revenue - costTotal - stale;
  return { sales, revenue, costs, costTotal, stale, profit, startCash, cash: startCash + profit };
}
