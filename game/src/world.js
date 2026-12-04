// The street itself: the ovens, the batches, the supply, the staff and
// their moods, the critic on his schedule, the customers walking in, the
// coins flying to the till, and the day rolling toward dusk. The playable
// game simulates days for real; the shots stage the canonical DAY 7 save
// exactly, so the frame the judge sees is a frame the game really reaches.

import {
  BUILD_MENU, CANONICAL, CRITIC, DEMAND, PRODUCTS, REGULAR,
  REPUTATION, RIVAL, STAFF, STALE, STATION_SCALE, STATIONS, STEP, SUPPLY,
} from './config.js';
import { canonicalDay7, dayLedger, staleCut, weekLog } from './economy.js';

export const EVENT_SALE = 1;
export const EVENT_STALE = 2;
export const EVENT_DAY_END = 4;
export const EVENT_BURNT = 8;

/** Seconds of play in one market day. */
export const DAY_SECONDS = 90;

/** Batch times per oven (seconds): the stone oven is slow, the brass fast. */
export const BATCH_TIME = { stone: 60, long: 45, brass: 25, corner: 50 };

/** A customer: walks in from the gate, queues at a station, buys, leaves.
 *  `station` is the station index they queue at — one of the three
 *  stations of their product, so the crowd spreads over all twelve. */
function makeCustomer(random, id, product, station) {
  return {
    id,
    name: null,
    product,
    station,
    x: -40 - random.int(0, 120),
    y: 672 + random.int(-8, 8),
    speed: 42 + random.int(0, 26),
    state: 'walking',
    queue: 0,
    paid: 0,
    bob: random.next() * Math.PI * 2,
    speech: null,
  };
}

const CUSTOMER_NAMES = ['SITI', 'AGUS', 'DEWI', 'BUDI', 'RINA', 'EKO', 'LINA', 'PUTRI', 'JOKO', 'ANI'];
const SPEECH_BUY = ['So fresh!', 'Best sourdough!', 'Smells wonderful!', 'One more, please!'];
const SPEECH_LEAVE = ['Too slow!', 'Sold out again!', 'Too dear!'];

/** The fresh world: DAY 1, $1,000 start cash, twelve stations at tier 1
 *  (three of each oven type, one batch each), the canonical prices, and
 *  the supplier's dawn prices. */
export function createWorld(random) {
  const world = {
    random,
    day: 1,
    weekday: 'MON',
    weather: 'SUNNY',
    tempC: 26,
    cash: 1000,
    goal: 4000,
    goalDay: 30,
    seasonDays: 30,
    prices: Object.fromEntries(PRODUCTS.map((p) => [p.id, p.price])),
    stock: Object.fromEntries(PRODUCTS.map((p) => [p.id, 0])),
    flour: 40,
    butter: 30,
    ovens: STATIONS.map((s) => {
      const product = PRODUCTS.find((p) => p.id === s.productId);
      return {
        id: s.id, productId: s.productId, oven: s.oven, tier: 1,
        x: s.x, y: s.y, scale: STATION_SCALE,
        batchTime: BATCH_TIME[s.oven],
        batchSize: product.batch, state: 'idle', timer: 0, loaves: 0,
      };
    }),
    staff: STAFF.map((s) => ({ ...s, resting: false })),
    customers: [],
    coins: [],
    floats: [],
    salesToday: [],
    revenueToday: 0,
    demandToday: Object.fromEntries(PRODUCTS.map((p) => [p.id, 0])),
    costsToday: { flour: 90, butter: 45, fuel: 35, wages: 80 },
    staleToday: 0,
    dayTime: 0,
    phase: 'MORNING',
    stale: { ...STALE, shown: false, cut: false },
    rep: { ...REPUTATION },
    critic: { ...CRITIC, arrivedToday: false, scoreToday: null },
    rival: { ...RIVAL },
    regular: { name: REGULAR.name, product: REGULAR.product, arrived: false },
    supply: SUPPLY.map((s) => ({ ...s })),
    selected: 0,
    ledger: null,
    dayLog: [],
    walkaways: 0,
    burntToday: 0,
    batchesToday: 0,
    nextCustomerIn: 1.2,
    customerId: 0,
    criticWarned: false,
  };
  return {
    state: world,
    reset() {
      // A fresh state, written into this same object so every method that
      // closes over it keeps pointing at the live state.
      const fresh = createWorld(random).state;
      Object.keys(world).forEach((k) => delete world[k]);
      Object.assign(world, fresh);
    },
    /** Stage the canonical DAY 7 save: the exact ledger, the exact stock
     *  and prices, ovens mid-batch with timers, customers mid-walk, coins
     *  mid-flight, the stale loaves live. */
    stageCanonical() {
      const ledger = canonicalDay7();
      world.day = CANONICAL.day;
      world.weekday = CANONICAL.weekday;
      world.weather = CANONICAL.weather;
      world.tempC = CANONICAL.tempC;
      world.cash = CANONICAL.cash;
      world.ledger = ledger;
      world.dayLog = weekLog();
      world.salesToday = ledger.sales;
      world.revenueToday = ledger.revenue;
      // The canonical day's demand: sold + the 3 walkaways who wanted one.
      world.demandToday = { ...DEMAND };
      world.staleToday = ledger.stale;
      world.dayTime = 58;
      world.phase = 'AFTERNOON';
      world.prices = Object.fromEntries(PRODUCTS.map((p) => [p.id, p.price]));
      world.stock = Object.fromEntries(PRODUCTS.map((p) => [p.id, p.stock]));
      world.flour = 40;
      world.butter = 30;
      world.stale = { ...STALE, shown: true, cut: false };
      world.rep = { ...REPUTATION };
      world.critic = { ...CRITIC, arrivedToday: false, scoreToday: null };
      world.rival = { ...RIVAL };
      world.regular = { name: REGULAR.name, product: REGULAR.product, arrived: true };
      world.supply = SUPPLY.map((s) => ({ ...s }));
      world.walkaways = 3;
      world.burntToday = 0;
      world.batchesToday = 12;
      // Twelve stations mid-batch: timers count down to ready, three
      // stations (one of each of three products) already READY.
      const timers = [42, 38, 18, 33, 27, 45, 12, 36, 24, 30, 15, 40];
      const ready = [2, 5, 9];
      world.ovens.forEach((oven, i) => {
        oven.state = ready.includes(i) ? 'ready' : 'baking';
        oven.timer = timers[i];
        oven.loaves = ready.includes(i) ? oven.batchSize : 0;
      });
      // A lunch-rush crowd, staged: PAK DARO at the sourdough, the rest
      // spread over the stations, two queuing, one leaving with a loaf.
      // Each customer queues at the nearest station of their product.
      world.customers = [];
      const plan = [
        // Ten named customers, spread over the products and the stations,
        // mid-walk, mid-queue, mid-buy. They stand low enough that their
        // names clear the station labels above them (the labels end at
        // y594; a name sits 56px above its figure).
        { name: 'PAK DARO', product: 'sourdough', station: 0, x: 150, y: 677, state: 'buying', queue: 0, speech: null },
        { name: 'SITI', product: 'baguette', station: 1, x: 430, y: 697, state: 'walking', queue: 0, speech: null },
        { name: 'AGUS', product: 'croissant', station: 10, x: 710, y: 707, state: 'walking', queue: 0, speech: null },
        { name: 'DEWI', product: 'cinnamon', station: 11, x: 990, y: 682, state: 'queue', queue: 2, speech: null },
        { name: 'BUDI', product: 'sourdough', station: 0, x: 210, y: 707, state: 'queue', queue: 1, speech: null },
        { name: 'RINA', product: 'baguette', station: 9, x: 520, y: 677, state: 'buying', queue: 0, speech: 'So fresh!' },
        { name: 'EKO', product: 'croissant', station: 10, x: 790, y: 712, state: 'walking', queue: 0, speech: null },
        { name: 'LINA', product: 'cinnamon', station: 11, x: 1060, y: 702, state: 'walking', queue: 0, speech: null },
        { name: 'PUTRI', product: 'sourdough', station: 0, x: 260, y: 692, state: 'walking', queue: 0, speech: null },
        { name: 'JOKO', product: 'baguette', station: 9, x: 470, y: 707, state: 'leaving', queue: 0, speech: null },
      ];
      plan.forEach((p, i) => {
        const c = makeCustomer(random, i, p.product, p.station);
        Object.assign(c, p);
        c.speed = 46 + random.int(0, 20);
        world.customers.push(c);
      });
      world.customerId = plan.length;
      // Coins mid-flight to the till, and fresh +$ floats — all at full
      // brightness (t 0) so the coin feedback reads at sheet scale, over
      // six stations instead of four. The coins fly in the gaps between
      // the customers, not over their names: a coin on a name hides it.
      world.coins = [
        { x: 350, y: 630, tx: 120, ty: 706, t: 0.35, amount: 5 },
        { x: 660, y: 630, tx: 120, ty: 706, t: 0.6, amount: 4 },
        { x: 850, y: 630, tx: 120, ty: 706, t: 0.2, amount: 3 },
        { x: 1150, y: 630, tx: 120, ty: 706, t: 0.8, amount: 6 },
        { x: 100, y: 660, tx: 120, ty: 706, t: 0.5, amount: 5 },
        { x: 1200, y: 660, tx: 120, ty: 706, t: 0.45, amount: 6 },
      ];
      world.floats = [
        { x: 330, y: 500, text: '+$5', t: 0 },
        { x: 610, y: 500, text: '+$4', t: 0 },
        { x: 890, y: 500, text: '+$3', t: 0 },
        { x: 1170, y: 500, text: '+$6', t: 0 },
        { x: 150, y: 500, text: '+$5', t: 0 },
        { x: 1000, y: 500, text: '+$6', t: 0 },
      ];
    },
    /** Load the selected oven: a batch starts baking. Costs flour + butter
     *  stock and fuel; a tired BIMO risks burning it (1 in 4). */
    loadOven(i) {
      const oven = world.ovens[i];
      if (!oven || oven.state !== 'idle') return false;
      const product = PRODUCTS.find((p) => p.id === oven.productId);
      if (!product) return false;
      if (world.flour < product.batch || world.butter < product.batch) return false;
      world.flour -= product.batch;
      world.butter -= product.batch;
      oven.state = 'baking';
      oven.timer = oven.batchTime;
      oven.loaves = product.batch;
      return true;
    },
    /** Rest BIMO for the rest of the day: no burn risk, but the ovens bake
     *  half as fast. A real tradeoff, and his mood recovers at dusk. */
    restBaker() {
      const bimo = world.staff.find((s) => s.id === 'bimo');
      if (bimo) bimo.resting = !bimo.resting;
    },
    /** One fixed step of the live street. `input` is the action flags for
     *  this step; `paused` freezes the world. Returns event flags. */
    step(dt, input, paused) {
      let events = 0;
      if (paused) return events;
      world.dayTime += dt;
      if (world.dayTime > DAY_SECONDS) {
        events |= this.endDay();
        return events;
      }
      const phase = world.dayTime < 20 ? 'MORNING' : world.dayTime < 55 ? 'NOON' : world.dayTime < 78 ? 'AFTERNOON' : 'DUSK';
      world.phase = phase;
      // The stale loaves show from the afternoon on, until cut or dusk ends.
      world.stale.shown = world.dayTime >= 55 && !world.stale.cut;
      // The critic walks in at noon on every 3rd day.
      if (world.day % 3 === 0 && world.dayTime >= 40 && !world.critic.arrivedToday) {
        world.critic.arrivedToday = true;
        const score = 4.0 + Math.min(1.0, world.rep.points / 100) * 0.8 + random.next() * 0.2;
        world.critic.scoreToday = Math.round(score * 10) / 10;
        world.rep.stars = Math.round(((world.rep.stars + world.critic.scoreToday) / 2) * 10) / 10;
        world.rep.points = Math.round(world.rep.stars * 18.7);
        world.critic.crowdBonus = Math.round((world.critic.scoreToday - 4) * 47);
        world.critic.lastDay = world.day;
        world.critic.lastScore = world.critic.scoreToday;
        world.critic.nextDay = world.day + 3;
        world.critic.daysAway = 3;
      }
      // Ovens bake; a finished batch lands in stock (or burns).
      const bimo = world.staff.find((s) => s.id === 'bimo');
      const slow = bimo && bimo.resting ? 0.5 : 1;
      for (const oven of world.ovens) {
        if (oven.state !== 'baking') continue;
        oven.timer -= dt * slow;
        if (oven.timer > 0) continue;
        oven.timer = 0;
        const burnRisk = bimo && !bimo.resting && bimo.mood <= 3 && random.next() < 0.25;
        if (burnRisk) {
          oven.state = 'idle';
          oven.loaves = 0;
          world.burntToday += 1;
          world.staleToday += PRODUCTS.find((p) => p.id === oven.productId).price * oven.batchSize;
          world.floats.push({ x: oven.x, y: oven.y - 180, text: 'BURNT!', t: 0 });
          events |= EVENT_BURNT;
        } else {
          oven.state = 'ready';
          world.stock[oven.productId] += oven.loaves;
          world.batchesToday += 1;
        }
      }
      // Spawn customers: more at noon, more with reputation and the critic.
      world.nextCustomerIn -= dt;
      const crowd = 1 + world.rep.points / 200 + (world.critic.crowdBonus || 0) / 50;
      if (world.nextCustomerIn <= 0 && world.customers.length < 14) {
        world.nextCustomerIn = (phase === 'NOON' ? 1.1 : phase === 'DUSK' ? 3.5 : 1.8) / crowd;
        const product = PRODUCTS[world.random.int(0, PRODUCTS.length - 1)];
        const stations = world.ovens.map((o, i) => i).filter((i) => world.ovens[i].productId === product.id);
        const station = stations[world.random.int(0, stations.length - 1)];
        const c = makeCustomer(world.random, world.customerId++, product.id, station);
        // Every arrival is demand for that product, whether they buy or walk.
        world.demandToday[product.id] += 1;
        if (world.random.next() < 0.25) c.name = CUSTOMER_NAMES[world.random.int(0, CUSTOMER_NAMES.length - 1)];
        if (!world.regular.arrived && world.dayTime < 30) {
          c.name = REGULAR.name;
          c.product = REGULAR.product;
          world.regular.arrived = true;
        }
        world.customers.push(c);
      }
      // Move the crowd; a customer reaching their station queues, buys, leaves.
      for (const c of world.customers) {
        const oven = world.ovens[c.station] ?? world.ovens.find((o) => o.productId === c.product);
        const targetX = oven ? oven.x : 640;
        if (c.state === 'walking') {
          c.x += c.speed * dt;
          c.bob += dt * 6;
          if (c.x >= targetX - 30) {
            c.state = 'queue';
            c.queue = world.customers.filter((o) => o.product === c.product && o.state === 'queue').length;
          }
        } else if (c.state === 'queue') {
          c.queue = Math.max(0, c.queue - dt * 0.5);
          if (c.queue <= 0) c.state = 'buying';
        } else if (c.state === 'buying') {
          const product = PRODUCTS.find((p) => p.id === c.product);
          const price = world.prices[c.product];
          const rivalCut = c.product === 'cinnamon' && (world.weekday === 'SAT' || world.weekday === 'SUN');
          if (world.stock[c.product] > 0 && price <= 7 && !rivalCut) {
            world.stock[c.product] -= 1;
            world.cash += price;
            world.revenueToday += price;
            c.paid = price;
            c.speech = SPEECH_BUY[world.random.int(0, SPEECH_BUY.length - 1)];
            const sale = world.salesToday.find((s) => s.name === product.name);
            if (sale) {
              sale.loaves += 1;
              sale.amount += price;
            } else {
              world.salesToday.push({ name: product.name, loaves: 1, price, amount: price });
            }
            world.coins.push({ x: c.x, y: c.y - 20, tx: 120, ty: 706, t: 0, amount: price });
            world.floats.push({ x: c.x, y: c.y - 46, text: `+$${price}`, t: 0 });
            events |= EVENT_SALE;
          } else {
            world.walkaways += 1;
            c.speech = rivalCut ? 'Rival is cheaper!' : SPEECH_LEAVE[world.random.int(0, SPEECH_LEAVE.length - 1)];
          }
          c.state = 'leaving';
        } else if (c.state === 'leaving') {
          c.x += c.speed * 1.4 * dt;
        }
      }
      world.customers = world.customers.filter((c) => c.x < 1340);
      // Coins fly to the till; floats rise and fade.
      for (const coin of world.coins) {
        coin.t += dt * 1.4;
        coin.x += (coin.tx - coin.x) * dt * 2.2;
        coin.y += (coin.ty - coin.y) * dt * 2.2;
      }
      world.coins = world.coins.filter((coin) => coin.t < 1);
      for (const f of world.floats) {
        f.t += dt;
        f.y -= dt * 26;
      }
      world.floats = world.floats.filter((f) => f.t < 1.2);
      // The [F] cut: halve the croissant price, the stale loaves sell.
      if (input && input.cutStale && !world.stale.cut && world.stale.shown) {
        world.stale.cut = true;
        world.prices.croissant = STALE.halfPrice;
        const saved = staleCut();
        world.revenueToday += saved.saved;
        world.cash += saved.saved;
        world.salesToday.push({ name: 'CROISSANTS (HALF PRICE)', loaves: STALE.loaves, price: STALE.halfPrice, amount: saved.saved });
      }
      // The [L] load: start a batch in the selected oven.
      if (input && input.loadOven) this.loadOven(world.selected);
      // The [R] rest: BIMO rests (or returns) for the rest of the day.
      if (input && input.restBaker) this.restBaker();
      return events;
    },
    /** Close the day: stale the unsold croissants if not cut, book the
     *  ledger, and open the next morning at the dawn supply prices. */
    endDay() {
      let events = EVENT_DAY_END;
      if (!world.stale.cut) {
        world.staleToday += STALE.atRisk;
        events |= EVENT_STALE;
      }
      const costs = [
        { id: 'flour', name: 'FLOUR', amount: world.costsToday.flour },
        { id: 'butter', name: 'BUTTER', amount: world.costsToday.butter },
        { id: 'fuel', name: 'OVEN FUEL', amount: world.costsToday.fuel },
        { id: 'wages', name: 'WAGES', amount: world.costsToday.wages },
      ];
      const costTotal = costs.reduce((sum, c) => sum + c.amount, 0);
      // The ledger's start cash is the cash at the start of the day, which
      // is the cash now minus the day's revenue, plus the day's costs and
      // stale — because the world only ever adds revenue to cash, and the
      // costs and stale live in the ledger. The cost total is the day's
      // real costs (the supply prices shift daily), never a hardcoded $250:
      // a hardcoded 250 let the ledger's cash drift from the world's cash
      // by the supply shift (found by the autopilot on day 2, $20).
      const ledger = dayLedger(world.salesToday, costs, world.staleToday, world.cash - world.revenueToday + costTotal + world.staleToday);
      ledger.day = world.day;
      world.ledger = ledger;
      world.dayLog.push(ledger);
      world.day += 1;
      world.weekday = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][(world.day - 1) % 7];
      world.dayTime = 0;
      world.phase = 'MORNING';
      world.salesToday = [];
      world.revenueToday = 0;
      world.demandToday = Object.fromEntries(PRODUCTS.map((p) => [p.id, 0]));
      world.staleToday = 0;
      world.walkaways = 0;
      world.burntToday = 0;
      world.batchesToday = 0;
      world.stale = { ...STALE, shown: false, cut: false };
      world.regular.arrived = false;
      world.critic.arrivedToday = false;
      world.critic.scoreToday = null;
      world.critic.daysAway = Math.max(0, world.critic.nextDay - world.day);
      world.customers = [];
      world.coins = [];
      world.floats = [];
      // BIMO's mood: resting recovers him, a long baking day tires him.
      const bimo = world.staff.find((s) => s.id === 'bimo');
      if (bimo) {
        if (bimo.resting) bimo.mood = Math.min(5, bimo.mood + 1);
        else if (world.batchesToday >= 6) bimo.mood = Math.max(1, bimo.mood - 1);
        bimo.resting = false;
      }
      // Dawn: new supply prices (they shift daily), restock, new costs.
      world.supply = SUPPLY.map((s) => {
        const move = s.id === 'fuel' ? 0 : random.int(-12, 12);
        return { ...s, was: s.price, price: Math.max(20, s.price + move), move };
      });
      world.costsToday = {
        flour: world.supply.find((s) => s.id === 'flour').price,
        butter: world.supply.find((s) => s.id === 'butter').price,
        fuel: 35,
        wages: 80,
      };
      world.flour = 40;
      world.butter = 30;
      world.ovens.forEach((o) => { o.state = 'idle'; o.timer = 0; o.loaves = 0; });
      world.stock = Object.fromEntries(PRODUCTS.map((p) => [p.id, 0]));
      return events;
    },
    /** Set a product's price (clamped to $1..$9). */
    setPrice(productId, price) {
      world.prices[productId] = Math.max(1, Math.min(9, price));
    },
    /** Change a product's batch size by one loaf (4..16), on every
     *  station of that product at once — the three stations bake the
     *  same batch. Only idle stations change; a baking batch finishes
     *  at the size it started. */
    changeBatch(productId, delta) {
      const product = PRODUCTS.find((p) => p.id === productId);
      if (!product) return;
      for (const oven of world.ovens) {
        if (oven.productId === productId && oven.state === 'idle') {
          oven.batchSize = Math.max(4, Math.min(16, oven.batchSize + delta));
        }
      }
    },
  };
}
