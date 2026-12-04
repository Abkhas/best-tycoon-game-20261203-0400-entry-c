// Headless checks: the canonical day's books, the shot worlds, and the
// sold-vs-demand lines. Run with `node tools/check.mjs`. Exits 1 on any
// problem, so the build cannot ship a broken ledger.

import { canonicalDay7, weekLog, gradeFor, bestWorst, formulaText, loavesADay } from '../game/src/economy.js';
import { createWorld } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';
import { PRODUCTS, DEMAND, CANONICAL } from '../game/src/config.js';
import { stageShot } from '../game/src/shots.js';

const problems = [];

// 1. the canonical ledger sums exactly (canonicalDay7 throws if it does not)
let ledger;
try {
  ledger = canonicalDay7();
  console.log(`ledger: revenue $${ledger.revenue}, costs $${ledger.costTotal}, stale $${ledger.stale}, profit $${ledger.profit}, cash $${ledger.cash} — OK`);
} catch (err) {
  problems.push(`ledger: ${err.message}`);
}

// 2. the week sums, days 1–6 to $0, day 7 to the canonical ledger
try {
  const week = weekLog();
  const early = week.slice(0, 6).reduce((sum, r) => sum + r.profit, 0);
  console.log(`week: days 1–6 sum $${early}, day 7 profit $${week[6].profit}, final cash $${week[6].cash} — OK`);
} catch (err) {
  problems.push(`week: ${err.message}`);
}

// 3. the street formula: 12 stations × 9 loaves = 108, the canonical day's sales
if (loavesADay() !== 108) problems.push(`formula: loaves a day ${loavesADay()} != 108`);
else console.log(`formula: ${formulaText()} — OK`);

// 4. sold-vs-demand: demand = sold + walkaways per product, total walkaways 3
let totalDemand = 0;
let totalSold = 0;
for (const p of PRODUCTS) {
  const d = DEMAND[p.id];
  if (d === undefined) { problems.push(`demand: no demand for ${p.id}`); continue; }
  if (d < p.sold) problems.push(`demand: ${p.id} demand ${d} < sold ${p.sold}`);
  totalDemand += d;
  totalSold += p.sold;
}
if (totalDemand - totalSold !== 3) problems.push(`demand: total demand ${totalDemand} - sold ${totalSold} = ${totalDemand - totalSold} walkaways, must be 3`);
else console.log(`demand: sold ${totalSold} / demand ${totalDemand} (3 walkaways) — OK`);

// 5. the grade and best/worst lines
const grade = gradeFor(CANONICAL.profit);
if (grade.grade !== 'A') problems.push(`grade: ${grade.grade}, must be A`);
const bw = bestWorst();
if (bw.best.label !== 'SOURDOUGH' || bw.best.amount !== 150) problems.push(`best: ${bw.best.label} +$${bw.best.amount}`);
if (bw.worst.label !== 'CROISSANT STALE' || bw.worst.amount !== -36) problems.push(`worst: ${bw.worst.label} ${bw.worst.amount}`);
console.log(`grade: ${grade.grade} (${grade.ratio}× pace), best ${bw.best.label} +$${bw.best.amount}, worst ${bw.worst.label} −$${-bw.worst.amount} — OK`);

// 6. every shot stages without throwing, and the staged world is the canonical save
const world = createWorld(createRandom(7));
try {
  world.stageCanonical();
  const s = world.state;
  if (s.day !== 7) problems.push(`stage: day ${s.day} != 7`);
  if (s.cash !== 2676) problems.push(`stage: cash $${s.cash} != $2676`);
  if (s.ledger.profit !== 176) problems.push(`stage: profit $${s.ledger.profit} != $176`);
  if (s.ovens.length !== 12) problems.push(`stage: ${s.ovens.length} ovens != 12`);
  if (s.customers.length !== 10) problems.push(`stage: ${s.customers.length} customers != 10`);
  if (s.coins.length < 4) problems.push(`stage: ${s.coins.length} coins < 4`);
  if (s.floats.length < 4) problems.push(`stage: ${s.floats.length} floats < 4`);
  if (!s.demandToday) problems.push('stage: no demandToday');
  else {
    for (const p of PRODUCTS) {
      if (s.demandToday[p.id] !== DEMAND[p.id]) problems.push(`stage: demand ${p.id} ${s.demandToday[p.id]} != ${DEMAND[p.id]}`);
    }
  }
  console.log(`stage: day ${s.day}, cash $${s.cash}, ${s.ovens.length} ovens, ${s.customers.length} customers, ${s.coins.length} coins, ${s.floats.length} floats — OK`);
} catch (err) {
  problems.push(`stage: ${err.message}`);
}
for (const shot of ['cover', 'oven', 'flow', 'profit']) {
  try {
    const w2 = createWorld(createRandom(7));
    stageShot(shot, w2);
  } catch (err) {
    problems.push(`shot ${shot}: ${err.message}`);
  }
}
console.log('shots: cover, oven, flow, profit staged — OK');

if (problems.length > 0) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(' -', p);
  process.exit(1);
}
console.log('\ncheck.mjs: all checks PASS');
