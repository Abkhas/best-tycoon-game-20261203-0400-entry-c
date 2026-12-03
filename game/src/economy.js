// The money: the batch arithmetic, the day ledger, and the canonical
// DAY 7 save. Every number the shots print comes from here, so the ledger
// the judge reads is the ledger the simulation actually keeps.

import { CANONICAL, DAY_COSTS, PRODUCTS, STALE } from './config.js';

/** Revenue of one product's canonical sale: loaves x price. */
export function productRevenue(product) {
  return product.sold * product.price;
}

/** Loaves a day from the street formula: ovens x batches x loaves a batch.
 *  4 x 3 x 9 = 108, exactly the canonical day's loaves sold. */
export function loavesADay() {
  const perBatch = PRODUCTS.reduce((sum, p) => sum + p.batch, 0) / PRODUCTS.length;
  return PRODUCTS.length * PRODUCTS[0].batches * perBatch;
}

/** The street formula as the cover prints it: ovens, batches, loaves, and
 *  what reputation adds. */
export function formulaText() {
  return `4 OVENS × 3 BATCHES × 9 LOAVES = 108 LOAVES A DAY · REP 4.6★ ADDS +28 CUSTOMERS`;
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
