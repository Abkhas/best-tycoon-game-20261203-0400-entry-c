// The four screenshot scenes. Each one stages the canonical DAY 7 save
// and returns the screen to draw over it, so the frame is what the game
// really looks like at DAY 7 and the same seed always gives the same frame.
// 01-cover: the title screen over the live morning street.
// 02-oven:  the oven-loading view (batches, fuel, finish times) + supply
//          board + staff wages and moods.
// 03-flow:  the customer flow at the lunch rush (queues, the named regular,
//          the critic's +28 customers).
// 04-profit: the DAY 7 profit screen, the exact ledger.

import { SCREEN_FLOW, SCREEN_OVEN, SCREEN_PROFIT, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene and return the screen to draw and the cash
 * to show. Any unknown name is the cover.
 */
export function stageShot(name, world) {
  world.stageCanonical();
  if (name === 'oven') return { screen: SCREEN_OVEN, best: world.state.cash };
  if (name === 'flow') return { screen: SCREEN_FLOW, best: world.state.cash };
  if (name === 'profit') return { screen: SCREEN_PROFIT, best: world.state.cash };
  return { screen: SCREEN_TITLE, best: world.state.cash };
}
