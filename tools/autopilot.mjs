// Headless autopilot: plays eight days the way a decent player would —
// load every oven the flour and butter allow, cut the stale loaves when
// they show, rest BIMO when he is tired — and proves every day closes,
// every book balances, and no day hangs. Run with `node tools/autopilot.mjs`.

import { createWorld, EVENT_DAY_END } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';
import { STEP } from '../game/src/config.js';

const DAYS = 8;
const world = createWorld(createRandom(20261204));
let worstCash = Infinity;
let totalProfit = 0;

for (let day = 1; day <= DAYS; day += 1) {
  const startDay = world.state.day;
  const startCash = world.state.cash;
  let steps = 0;
  const maxSteps = 60 * 240;
  while (world.state.day === startDay && steps < maxSteps) {
    // Load every idle oven the flour and butter allow.
    for (let i = 0; i < world.state.ovens.length; i += 1) {
      world.loadOven(i);
    }
    // Rest BIMO when he is tired (mood 3 or below) so he does not burn batches.
    const bimo = world.state.staff.find((s) => s.id === 'bimo');
    if (bimo && bimo.mood <= 3 && !bimo.resting) world.restBaker();
    const events = world.step(STEP, {
      cutStale: world.state.stale.shown && !world.state.stale.cut,
      loadOven: false,
      restBaker: false,
    }, false);
    steps += 1;
    if (events & EVENT_DAY_END) break;
  }
  if (world.state.day === startDay) {
    console.log(`day ${startDay}: HUNG after ${steps} steps`);
    process.exit(1);
  }
  const ledger = world.state.ledger;
  if (!ledger) {
    console.log(`day ${startDay}: no ledger after the day closed`);
    process.exit(1);
  }
  if (ledger.revenue - ledger.costTotal - ledger.stale !== ledger.profit) {
    console.log(`day ${startDay}: books do not balance (${ledger.revenue} - ${ledger.costTotal} - ${ledger.stale} != ${ledger.profit})`);
    process.exit(1);
  }
  if (ledger.cash !== world.state.cash) {
    console.log(`day ${startDay}: cash $${world.state.cash} != ledger cash $${ledger.cash}`);
    process.exit(1);
  }
  worstCash = Math.min(worstCash, world.state.cash);
  totalProfit += ledger.profit;
  console.log(`day ${startDay}: profit $${ledger.profit}, cash $${world.state.cash}, revenue $${ledger.revenue}, stale $${ledger.stale}, walkaways ${world.state.walkaways} — OK`);
}

console.log(`\nautopilot: ${DAYS} days, worst cash $${worstCash}, total profit $${totalProfit} — OK`);
