// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between six screens: title, market, oven, flow, profit and paused.
// ?seed=N fixes the street's randomness. ?shot=cover|oven|flow|profit
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { STATIONS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY_END } from './world.js';
import {
  ACTION_CONFIRM, ACTION_CUT_STALE, ACTION_LOAD_OVEN, ACTION_NEXT_DAY,
  ACTION_OVEN_VIEW, ACTION_PAUSE, ACTION_REST_BAKER, createInput,
} from './input.js';
import {
  createRenderer, SCREEN_FLOW, SCREEN_MARKET, SCREEN_OVEN, SCREEN_PAUSED,
  SCREEN_PROFIT, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// Debug handle for the maker's own playtest; the game never reads it.
window.__oven = world;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_MARKET;
    announce('Day 1. Load your ovens, then watch the crowd.');
  }

  function endDayToProfit() {
    screen = SCREEN_PROFIT;
    announce(`Day ${world.state.day} done. Profit ${world.state.ledger ? world.state.ledger.profit : 0}.`);
  }

  /** Screen changes and oven keys for this frame's drained input. */
  function handleActions(actions, batchDelta, clicks) {
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_PROFIT) screen = SCREEN_MARKET;
    else if (actions & ACTION_PAUSE && screen === SCREEN_MARKET) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_MARKET;
      announce('Baking.');
    }
    if (actions & ACTION_OVEN_VIEW && (screen === SCREEN_MARKET || screen === SCREEN_OVEN)) {
      screen = screen === SCREEN_OVEN ? SCREEN_MARKET : SCREEN_OVEN;
    }
    if (actions & ACTION_NEXT_DAY && screen === SCREEN_MARKET) {
      world.endDay();
      endDayToProfit();
    }
    if (screen === SCREEN_MARKET || screen === SCREEN_OVEN) {
      world.state.selected = input.selectedOven();
      if (batchDelta !== 0) {
        const oven = world.state.ovens[world.state.selected];
        if (oven) world.changeBatch(oven.productId, batchDelta);
      }
    }
    // Clicks: a station click selects it; a click on the stale banner cuts.
    for (const click of clicks) {
      if (screen !== SCREEN_MARKET && screen !== SCREEN_OVEN) continue;
      STATIONS.forEach((s, i) => {
        if (Math.abs(click.x - s.x) < 80 && click.y > s.y - 190 && click.y < s.y + 70) {
          world.state.selected = i;
          input.selectOven(i);
        }
      });
      if (click.y > 68 && click.y < 108 && click.x > 20 && click.x < 500 && world.state.stale.shown) {
        world.step(0, { cutStale: true }, false);
      }
    }
  }

  /** One fixed step of the street, given this frame's drained actions. */
  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, {}, true);
      return;
    }
    if (screen !== SCREEN_MARKET) return;
    const events = world.step(STEP, {
      cutStale: !!(actions & ACTION_CUT_STALE),
      loadOven: !!(actions & ACTION_LOAD_OVEN),
      restBaker: !!(actions & ACTION_REST_BAKER),
    }, false);
    if (events & EVENT_DAY_END) endDayToProfit();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Drain the input once per frame and hand it to both halves, so no
    // press is lost between the screen handler and the world step.
    const actions = input.takeActions();
    const batchDelta = input.takeBatchDelta();
    const clicks = input.takeClicks();
    handleActions(actions, batchDelta, clicks);
    if (screen === SCREEN_TITLE || screen === SCREEN_MARKET) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_MARKET)) {
        step(actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, world.state.cash);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_MARKET) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Oven Street. Press Space to open your bakery.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
