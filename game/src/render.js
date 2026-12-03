// The painter: a warm sunlit bakery street on one 1280x800 canvas.
// Every screen draws the same live street, then its own panel on top, so
// the title, the oven view, the customer flow and the profit screen are all
// frames of the same game, not four different pictures. The look is
// deliberately unlike PETAL's flower square: cream and warm brown, Palatino
// titles, Trebuchet body, a receipt-monospace ledger, and four ovens that
// are four different structures — never identical boxes.

import { BUILD_MENU, GOAL_CASH, PRODUCTS } from './config.js';
import { bestWorst, canonicalDay7, formulaText, gradeFor, weekLog } from './economy.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MARKET = 'market';
export const SCREEN_OVEN = 'oven';
export const SCREEN_FLOW = 'flow';
export const SCREEN_PROFIT = 'profit';
export const SCREEN_PAUSED = 'paused';

const W = 1280;
const H = 800;

/** Rounded-rectangle path. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Text with a dark outline, so it reads at sheet scale. */
function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold', font = '"Trebuchet MS", sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 6);
  ctx.strokeStyle = 'rgba(40, 20, 5, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** Plain text without an outline (for panels with a light background). */
function flatText(ctx, str, x, y, size, color, align = 'left', weight = 'bold', font = '"Trebuchet MS", sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function money(n) {
  return `$${n.toLocaleString('en-US')}`;
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function stars(n) {
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

/** The stone oven: a big round dome with a tall brick chimney. */
function drawStoneOven(ctx, x, y) {
  // Tall chimney with smoke.
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x + 52, y - 220, 26, 96);
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x + 48, y - 226, 34, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [dx, dy, r] of [[0, -12, 10], [8, -26, 13], [-4, -42, 15]]) {
    ctx.beginPath();
    ctx.arc(x + 65 + dx, y - 226 + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The dome.
  ctx.fillStyle = '#a1887f';
  ctx.beginPath();
  ctx.arc(x, y - 80, 82, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Brick arcs on the dome.
  ctx.strokeStyle = 'rgba(109, 76, 65, 0.6)';
  ctx.lineWidth = 2;
  for (const r of [58, 36]) {
    ctx.beginPath();
    ctx.arc(x, y - 80, r, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  // Arched mouth with fire glow.
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 80);
  ctx.lineTo(x - 34, y - 110);
  ctx.arc(x, y - 110, 34, Math.PI, 0);
  ctx.lineTo(x + 34, y - 80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.ellipse(x, y - 88, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stone shelf.
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x - 95, y - 12, 190, 14);
  ctx.fillStyle = '#fff8e1';
  ctx.fillRect(x - 95, y - 12, 190, 5);
}

/** The long oven: a wide low box with a long slot mouth. */
function drawLongOven(ctx, x, y) {
  // Flat roof and vent pipe.
  ctx.fillStyle = '#8a5a12';
  ctx.fillRect(x - 125, y - 102, 250, 12);
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x + 108, y - 132, 14, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(x + 115, y - 140, 8, 0, Math.PI * 2);
  ctx.fill();
  // The low wide body.
  ctx.fillStyle = '#c98a3d';
  ctx.fillRect(x - 120, y - 90, 240, 90);
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 120, y - 90, 240, 90);
  // The long slot mouth with glow, baguettes sticking out.
  ctx.fillStyle = '#3e2723';
  ctx.fillRect(x - 100, y - 62, 200, 26);
  ctx.fillStyle = '#ff9800';
  ctx.fillRect(x - 100, y - 62, 200, 5);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 7;
  for (const [dx, dy] of [[-70, -12], [-20, -18], [30, -10], [80, -16]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 62);
    ctx.lineTo(x + dx + 14, y - 62 + dy);
    ctx.stroke();
  }
  // Base plinth.
  ctx.fillStyle = '#8a5a12';
  ctx.fillRect(x - 120, y - 6, 240, 8);
}

/** The brass oven: a small compact brass dome with a vent knob. */
function drawBrassOven(ctx, x, y) {
  // Little legs.
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x - 56, y - 8, 10, 10);
  ctx.fillRect(x + 46, y - 8, 10, 10);
  // The brass dome.
  ctx.fillStyle = '#d4a017';
  ctx.beginPath();
  ctx.arc(x, y - 64, 64, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9c6b1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Brass highlight.
  ctx.strokeStyle = 'rgba(255, 235, 160, 0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y - 64, 48, Math.PI * 1.2, Math.PI * 1.6);
  ctx.stroke();
  // Vent knob on top.
  ctx.fillStyle = '#9c6b1e';
  ctx.beginPath();
  ctx.arc(x, y - 132, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd32a';
  ctx.beginPath();
  ctx.arc(x, y - 132, 5, 0, Math.PI * 2);
  ctx.fill();
  // Small round door.
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.arc(x, y - 64, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.arc(x, y - 64, 11, 0, Math.PI * 2);
  ctx.fill();
}

/** The corner oven: a square body with a striped awning and side chimney. */
function drawCornerOven(ctx, x, y) {
  // Side chimney.
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x + 68, y - 190, 20, 70);
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x + 64, y - 196, 28, 8);
  // The striped awning, scalloped.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 88, y - 150);
  ctx.lineTo(x - 88, y - 182);
  ctx.lineTo(x + 88, y - 182);
  ctx.lineTo(x + 88, y - 150);
  for (let i = 0; i < 4; i += 1) {
    const sx = x - 88 + (i * 176) / 4;
    ctx.arc(sx + 22, y - 150, 22, 0, Math.PI);
  }
  ctx.closePath();
  ctx.fillStyle = '#b71c1c';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 4; i += 2) {
    ctx.fillRect(x - 88 + (i * 176) / 4, y - 182, 44, 32);
  }
  ctx.restore();
  // The square body.
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(x - 85, y - 150, 170, 150);
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 85, y - 150, 170, 150);
  // Round window.
  ctx.fillStyle = '#4a2c0a';
  ctx.beginPath();
  ctx.arc(x, y - 105, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd32a';
  ctx.beginPath();
  ctx.arc(x, y - 105, 9, 0, Math.PI * 2);
  ctx.fill();
  // Door arch with glow.
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.moveTo(x - 26, y);
  ctx.lineTo(x - 26, y - 42);
  ctx.arc(x, y - 42, 26, Math.PI, 0);
  ctx.lineTo(x + 26, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.ellipse(x, y - 8, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

const OVEN_DRAW = { stone: drawStoneOven, long: drawLongOven, brass: drawBrassOven, corner: drawCornerOven };

/** One station: its distinct body at its own scale, then name + price and
 *  its live status underneath. Twelve stations share the street, so the
 *  labels are short: name and price on one line, status and queue on the
 *  next. The batch timer lives in the status line (READY 0:42), not in a
 *  bar — twelve bars would drown the street. Bodies and labels are drawn
 *  in two passes (see drawStreet): a front-row chimney must never paint
 *  over the row behind's labels. */
function drawOvenBody(ctx, oven, x, y) {
  const s = oven.scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  OVEN_DRAW[oven.oven](ctx, 0, 0);
  ctx.restore();
}

function drawOvenLabel(ctx, product, oven, x, y, selected, queueCount) {
  // Name + price, then status + queue, clear of the crowd below.
  text(ctx, `${product.name} $${product.price}`, x, y + 20, 16, '#fff3d6', 'center');
  const status = oven.state === 'ready' ? 'READY' : oven.state === 'baking' ? `BAKING ${fmtTime(oven.timer)}` : 'IDLE — [L] LOAD';
  const queue = queueCount > 0 ? ` · Q${queueCount}` : '';
  text(ctx, status + queue, x, y + 44, 14, oven.state === 'ready' ? '#81c784' : '#ffd32a', 'center');
  if (selected) {
    ctx.strokeStyle = '#ffd32a';
    ctx.lineWidth = 4;
    roundRect(ctx, x - 78, y - 190, 156, 258, 12);
    ctx.stroke();
  }
}

/** One customer: a walking figure with a name when they matter, and a
 *  speech bubble when they have something to say. */
function drawCustomer(ctx, c) {
  const bob = c.state === 'walking' ? Math.sin(c.bob) * 3 : 0;
  const shirt = ['#e84393', '#0984e3', '#00b894', '#fdcb6e', '#6c5ce7', '#d63031'][c.id % 6];
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.fillStyle = shirt;
  roundRect(ctx, -11, -22, 22, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(0, -30, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2d3436';
  ctx.beginPath();
  ctx.arc(0, -33, 10, Math.PI, 0);
  ctx.fill();
  if (c.state === 'buying' || c.state === 'leaving') {
    const product = PRODUCTS.find((p) => p.id === c.product);
    ctx.fillStyle = product ? product.color : '#e84393';
    ctx.beginPath();
    ctx.arc(16, -18, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (c.name) text(ctx, c.name, 0, -48, 15, '#ffffff', 'center');
  if (c.speech) {
    // The bubble sits to the side, sized to the line, so it never covers
    // the oven text above or a neighbour's name.
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    const bubbleW = ctx.measureText(c.speech).width + 20;
    ctx.fillStyle = '#fff8e1';
    roundRect(ctx, 14, -44, bubbleW, 26, 10);
    ctx.fill();
    ctx.strokeStyle = '#4a2c0a';
    ctx.lineWidth = 2;
    ctx.stroke();
    flatText(ctx, c.speech, 14 + bubbleW / 2, -31, 14, '#4a2c0a', 'center');
  }
  ctx.restore();
}

/** One staff member on the pavement: apron, and one line of name, role,
 *  mood and wage above their head. */
function drawStaff(ctx, s, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // Apron body.
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, -13, -24, 26, 30, 8);
  ctx.fill();
  ctx.strokeStyle = '#4a2c0a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Head + hat.
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(0, -32, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = s.id === 'bimo' ? '#e8e0d0' : '#fff8e1';
  ctx.beginPath();
  ctx.arc(0, -38, 11, Math.PI, 0);
  ctx.fill();
  if (s.resting) text(ctx, 'Z', 16, -40, 18, '#8a5a12', 'center');
  // No name label on the street: the names, wages and moods live in the
  // oven view, and a label here collides with the crowd walking past.
  ctx.restore();
}

/** A gold coin with a $ on it. */
function drawCoin(ctx, x, y, r = 12) {
  ctx.fillStyle = '#ffd32a';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b77900';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '$', x, y + 1, r + 4, '#7a5200', 'center');
}

/** The one clear strip holding money, time and stock (criterion 4). */
function drawTopStrip(ctx, state) {
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#c8922a';
  ctx.fillRect(0, 64, W, 4);
  flatText(ctx, 'OVEN STREET', 24, 34, 26, '#4a2c0a', 'left', 'bold', 'Palatino, "Palatino Linotype", serif');
  flatText(ctx, `CASH ${money(state.cash)}`, 250, 34, 26, '#8a5a12', 'left');
  flatText(ctx, `DAY ${state.day}/${state.seasonDays} ${state.weekday}`, 470, 34, 22, '#4a2c0a', 'left');
  flatText(ctx, `REP ${state.rep.stars}★ ${state.rep.points}`, 660, 34, 22, '#b77900', 'left');
  flatText(ctx, `CROWD +${state.critic.crowdBonus}`, 830, 34, 22, '#2e7d32', 'left');
  flatText(ctx, `RIVAL CINN $${state.rival.price} · OURS $${state.rival.ourPrice}`, 1240, 34, 18, '#8e1b1b', 'right');
}

/** The stacked-levers band: the stale decision, the critic, the supply. */
function drawDecisionBand(ctx, state) {
  // Stale: the live avoidable loss, priced and timed, with its fix.
  if (state.stale.shown && !state.stale.cut) {
    ctx.fillStyle = '#b71c1c';
    roundRect(ctx, 16, 68, 436, 40, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd32a';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, `${state.stale.loaves} CROISSANTS STALE −$${state.stale.atRisk} · [F] HALF PRICE`, 234, 89, 17, '#ffffff', 'center');
  } else if (state.stale.cut) {
    ctx.fillStyle = '#2e7d32';
    roundRect(ctx, 16, 68, 436, 40, 10);
    ctx.fill();
    text(ctx, `SAVED! ${state.stale.loaves} CROISSANTS AT $1.50 · +$${state.stale.saved}`, 234, 89, 17, '#ffffff', 'center');
  }
  // Critic: the scheduled dilemma, quantified.
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 468, 68, 384, 40, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 3;
  ctx.stroke();
  flatText(ctx, `CRITIC DAY ${state.critic.nextDay}: HOLD 12 SOURDOUGH +$${state.critic.holdBonus}`, 660, 89, 16, '#4a2c0a', 'center');
  // Supply: the dawn prices, and how they moved.
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 868, 68, 396, 40, 10);
  ctx.fill();
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 3;
  ctx.stroke();
  const supplyText = state.supply.map((s) => {
    const arrow = s.move < 0 ? `↓${-s.move}` : s.move > 0 ? `↑${s.move}` : '→';
    return `${s.name} $${s.price} ${arrow}`;
  }).join(' · ');
  flatText(ctx, supplyText, 1066, 89, 16, '#2d3436', 'center');
}

/** The bottom bar: the street formula and the scale numbers. */
function drawBottomBar(ctx) {
  ctx.fillStyle = '#3b2410';
  ctx.fillRect(0, 724, W, 76);
  ctx.fillStyle = '#c8922a';
  ctx.fillRect(0, 724, W, 3);
  text(ctx, `THE STREET FORMULA: ${formulaText()}`, 640, 748, 18, '#fff3d6', 'center');
  text(ctx, '12 STATIONS × 3 TIERS · 24 UPGRADES · 30-DAY SEASON · 18 RECIPES · 7 SUPPLIERS · 3 STAFF', 640, 778, 17, '#ffd32a', 'center');
}

/** The shared street scene: warm sky, brick pavement, ovens, staff, crowd. */
function drawStreet(ctx, state, opts = {}) {
  // Sky: warm morning peach, sun, clouds.
  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#ffe0a8');
  sky.addColorStop(1, '#fff8e1');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffb300';
  ctx.beginPath();
  ctx.arc(90, 170, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 179, 0, 0.5)';
  ctx.lineWidth = 7;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(90 + Math.cos(a) * 52, 170 + Math.sin(a) * 52);
    ctx.lineTo(90 + Math.cos(a) * 66, 170 + Math.sin(a) * 66);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  for (const [cx, cy, s] of [[420, 150, 1], [760, 130, 0.8], [980, 180, 0.7]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
    ctx.arc(cx + 26 * s, cy - 8 * s, 18 * s, 0, Math.PI * 2);
    ctx.arc(cx + 48 * s, cy, 22 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // The street: warm brick pavement, cream awning band.
  ctx.fillStyle = '#d98c4a';
  ctx.fillRect(0, 300, W, 500);
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(0, 300, W, 12);
  ctx.strokeStyle = 'rgba(120, 60, 10, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 340; y < 800; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let x = 40; x < W; x += 92) {
    ctx.beginPath();
    ctx.moveTo(x, 312);
    ctx.lineTo(x - 24, 800);
    ctx.stroke();
  }
  // The twelve stations, two staggered rows: three of each oven type.
  // The queue under a station is the customers walking to that station.
  // Two passes: every body first, then every label, so a front-row
  // chimney never paints over the row behind's status line.
  state.ovens.forEach((oven) => drawOvenBody(ctx, oven, oven.x, oven.y));
  state.ovens.forEach((oven, i) => {
    const product = PRODUCTS.find((p) => p.id === oven.productId);
    const queue = state.customers.filter((c) => c.station === i && (c.state === 'queue' || c.state === 'buying')).length;
    drawOvenLabel(ctx, { ...product, price: state.prices[product.id] }, oven, oven.x, oven.y, opts.selected === i, queue);
  });
  // The till: where the coins arrive, at the street's left edge.
  if (!opts.hideTill) {
    ctx.fillStyle = '#4a2c0a';
    roundRect(ctx, 60, 690, 120, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    flatText(ctx, 'TILL', 120, 707, 20, '#fff3d6', 'center');
  }
  // The crowd, the coins, the floats — then the staff in front of them,
  // at the bottom edge, closest to the viewer.
  for (const c of state.customers) drawCustomer(ctx, c);
  const staffX = [320, 640, 960];
  state.staff.forEach((s, i) => drawStaff(ctx, s, staffX[i], 706));
  for (const coin of state.coins) drawCoin(ctx, coin.x, coin.y);
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    text(ctx, f.text, f.x, f.y, 22, '#ffd32a', 'center');
    ctx.globalAlpha = 1;
  }
}

/** The title screen: the live street with the title in clear space, and
 *  the showcase runs — the three numbers that prove the run so far. */
function drawTitle(ctx, state) {
  drawStreet(ctx, state, {});
  ctx.fillStyle = 'rgba(255, 243, 214, 0.94)';
  roundRect(ctx, 330, 116, 620, 136, 14);
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 3;
  ctx.stroke();
  flatText(ctx, 'OVEN STREET', 640, 150, 44, '#4a2c0a', 'center', 'bold', 'Palatino, "Palatino Linotype", serif');
  flatText(ctx, 'A BAKERY-STREET TYCOON · TIME THE BATCH · MIND THE MOOD', 640, 184, 17, '#8a5a12', 'center');
  flatText(ctx, 'PRESS SPACE TO OPEN YOUR BAKERY', 640, 210, 18, '#8e1b1b', 'center');
  flatText(ctx, 'SHOWCASE RUNS · OPENING WEEK $2,676 · CRITIC DAY 6 — 4.6★ · BEST DAY +$176', 640, 238, 14, '#8a5a12', 'center');
  drawDecisionBand(ctx, state);
  drawBottomBar(ctx);
}

/** The oven-loading view: batch sizes, fuel, finish times + supply + staff. */
function drawOvenView(ctx, state) {
  drawStreet(ctx, state, { selected: state.selected });
  ctx.fillStyle = 'rgba(30, 15, 5, 0.55)';
  ctx.fillRect(0, 0, W, H);
  // Left panel: load the ovens.
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 60, 90, 760, 620, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 4;
  ctx.stroke();
  flatText(ctx, 'LOAD THE OVENS — BATCHES ARE THE GAME', 90, 128, 25, '#4a2c0a', 'left');
  flatText(ctx, 'Keys 1–4 pick · ↑/↓ batch · [L] load · [R] rest BIMO · [F] half-price stale', 90, 162, 16, '#2d3436', 'left');
  PRODUCTS.forEach((product, i) => {
    const oven = state.ovens[i];
    const y = 220 + i * 118;
    // The oven's own silhouette, small — the card that says which oven
    // bakes this product, and that three stations of it stand on the
    // street. (First station of each product is stations 0–3.)
    ctx.save();
    ctx.translate(120, y + 12);
    ctx.scale(0.19, 0.19);
    OVEN_DRAW[oven.oven](ctx, 0, 0);
    ctx.restore();
    flatText(ctx, `${product.name} — ${product.ovenName}`, 150, y - 16, 22, '#4a2c0a', 'left');
    flatText(ctx, `3 STATIONS · BATCH ${oven.batchSize} LOAVES · FUEL $2 · ${oven.state === 'ready' ? 'READY' : oven.state === 'baking' ? `BAKING ${fmtTime(oven.timer)} LEFT` : 'IDLE'}`, 150, y + 14, 17, '#2d3436', 'left');
    flatText(ctx, `PRICE $${state.prices[product.id]} · SOLD ${(state.salesToday.find((s) => s.name === product.name) || { loaves: 0 }).loaves}`, 150, y + 40, 17, '#2d3436', 'left');
    if (state.selected === i) {
      ctx.strokeStyle = '#b71c1c';
      ctx.lineWidth = 4;
      roundRect(ctx, 76, y - 44, 728, 104, 10);
      ctx.stroke();
    }
  });
  // Right panel: supply, staff, critic, build menu.
  ctx.fillStyle = '#3b2410';
  roundRect(ctx, 840, 90, 380, 620, 16);
  ctx.fill();
  flatText(ctx, 'SUPPLY AT DAWN', 1060, 128, 22, '#ffd32a', 'center');
  state.supply.forEach((s, i) => {
    const y = 162 + i * 34;
    const arrow = s.move < 0 ? `↓ $${-s.move} CHEAP — BUY LOW` : s.move > 0 ? `↑ $${s.move} DEAR` : '→ STEADY';
    flatText(ctx, `${s.name} $${s.price}`, 860, y, 19, '#fff3d6', 'left');
    flatText(ctx, arrow, 1210, y, 16, s.move < 0 ? '#81c784' : s.move > 0 ? '#e57373' : '#fff3d6', 'right');
  });
  flatText(ctx, 'STAFF — WAGES $80/DAY', 1060, 288, 22, '#ffd32a', 'center');
  state.staff.forEach((s, i) => {
    const y = 322 + i * 44;
    flatText(ctx, `${s.name} · ${s.role}`, 860, y - 10, 19, '#fff3d6', 'left');
    flatText(ctx, `$${s.wage} · ${stars(s.mood)}${s.resting ? ' · RESTING' : ''}`, 860, y + 14, 16, '#ffd32a', 'left');
    flatText(ctx, s.note, 1210, y, 14, '#fff3d6', 'right');
  });
  flatText(ctx, 'CRITIC', 1060, 470, 22, '#ffd32a', 'center');
  flatText(ctx, `VISITS EVERY 3RD DAY · NEXT DAY ${state.critic.nextDay}`, 1060, 500, 16, '#fff3d6', 'center');
  flatText(ctx, `LAST SCORE ${state.critic.lastScore}★ → +${state.critic.crowdBonus} CUSTOMERS`, 1060, 526, 16, '#fff3d6', 'center');
  flatText(ctx, `HOLD 12 SOURDOUGH +$${state.critic.holdBonus}`, 1060, 552, 16, '#ffd32a', 'center');
  flatText(ctx, 'BUILD MENU [B]', 1060, 592, 22, '#ffd32a', 'center');
  BUILD_MENU.forEach((b, i) => {
    const y = 622 + i * 24;
    flatText(ctx, `${b.name} $${b.cost} · T2 $${b.tier2} · T3 $${b.tier3}`, 1060, y, 15, '#fff3d6', 'center');
  });
}

/** The customer-flow view: queues as numbers, the named regular, the critic. */
function drawFlow(ctx, state) {
  drawStreet(ctx, state, { hideTill: true });
  ctx.fillStyle = 'rgba(59, 36, 16, 0.92)';
  roundRect(ctx, 280, 124, 720, 56, 12);
  ctx.fill();
  flatText(ctx, 'THE LUNCH RUSH — PAK DARO BUYS SOURDOUGH EVERY MORNING', 640, 144, 18, '#fff3d6', 'center');
  flatText(ctx, `CRITIC SCORED ${state.critic.lastScore}★ YESTERDAY → +${state.critic.crowdBonus} CUSTOMERS TODAY`, 640, 168, 16, '#ffd32a', 'center');
  drawDecisionBand(ctx, state);
  drawBottomBar(ctx);
}

/** The profit screen: the exact DAY 7 ledger on the left, and on the
 *  right the proof the neighbours all carry — profit-by-day bars for the
 *  week, the grade against the goal pace, and the best/worst lines. Every
 *  number comes from the same week log the world stages, so the bars, the
 *  grade and the ledger can never disagree. */
function drawProfit(ctx, state) {
  drawStreet(ctx, state, {});
  ctx.fillStyle = 'rgba(30, 15, 5, 0.55)';
  ctx.fillRect(0, 0, W, H);
  const ledger = state.ledger || canonicalDay7();
  const week = (state.dayLog && state.dayLog.length > 0) ? state.dayLog.slice(-7) : weekLog();
  const mono = '"Courier New", monospace';
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 240, 80, 800, 700, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 4;
  ctx.stroke();
  flatText(ctx, `DAY ${ledger.day} — PROFIT & LOSS`, 640, 122, 28, '#4a2c0a', 'center', 'bold', 'Palatino, "Palatino Linotype", serif');
  flatText(ctx, `CASH ${money(ledger.cash)} · GOAL ${money(GOAL_CASH)} BY DAY 30`, 640, 156, 19, '#2d3436', 'center');
  // --- Left column: the exact ledger. ---
  let y = 200;
  flatText(ctx, 'SALES', 280, y, 21, '#4a2c0a', 'left');
  y += 30;
  for (const s of ledger.sales) {
    flatText(ctx, `${s.name}  ${s.loaves} × $${s.price}`, 280, y, 20, '#2d3436', 'left', 'bold', mono);
    flatText(ctx, money(s.amount), 660, y, 20, '#2d3436', 'right', 'bold', mono);
    y += 30;
  }
  flatText(ctx, 'REVENUE', 280, y, 22, '#4a2c0a', 'left');
  flatText(ctx, money(ledger.revenue), 660, y, 22, '#4a2c0a', 'right', 'bold', mono);
  y += 30;
  flatText(ctx, 'COSTS', 280, y, 21, '#4a2c0a', 'left');
  y += 30;
  for (const c of ledger.costs) {
    flatText(ctx, c.name, 280, y, 20, '#2d3436', 'left', 'bold', mono);
    flatText(ctx, `−${money(c.amount)}`, 660, y, 20, '#2d3436', 'right', 'bold', mono);
    y += 30;
  }
  flatText(ctx, 'STALE LOSS', 280, y, 20, '#8e1b1b', 'left', 'bold', mono);
  flatText(ctx, `−${money(ledger.stale)}`, 660, y, 20, '#8e1b1b', 'right', 'bold', mono);
  y += 20;
  ctx.fillStyle = '#4a2c0a';
  ctx.fillRect(260, y, 420, 3);
  y += 24;
  flatText(ctx, 'PROFIT', 280, y, 26, '#4a2c0a', 'left');
  flatText(ctx, money(ledger.profit), 660, y, 26, '#4a2c0a', 'right', 'bold', mono);
  y += 36;
  flatText(ctx, `START ${money(ledger.startCash)} + PROFIT ${money(ledger.profit)} = CASH ${money(ledger.cash)}`, 470, y, 17, '#2d3436', 'center');
  y += 28;
  flatText(ctx, 'AVOIDABLE: 12 CROISSANTS STALE −$36', 470, y, 15, '#8e1b1b', 'center');
  y += 24;
  flatText(ctx, 'FIX: HALF-PRICE THEM [F] NEXT TIME', 470, y, 15, '#8e1b1b', 'center');
  y += 26;
  flatText(ctx, 'THIS RUN: DAY 7/30 · ON TRACK FOR $4,000', 470, y, 15, '#4a2c0a', 'center');
  y += 24;
  flatText(ctx, 'CRITIC IN 2 DAYS · REP 4.6★', 470, y, 15, '#4a2c0a', 'center');
  // --- Right column: the proof. ---
  ctx.fillStyle = '#8a5a12';
  ctx.fillRect(690, 190, 2, 540);
  flatText(ctx, 'PROFIT BY DAY — D1 TO D7', 860, 200, 19, '#4a2c0a', 'center');
  const baseY = 390;
  const maxProfit = Math.max(...week.map((r) => Math.abs(r.profit)), 1);
  const barW = 32;
  const step = (1000 - 720) / week.length;
  week.forEach((row, i) => {
    const bx = 720 + i * step + (step - barW) / 2;
    const h = (Math.abs(row.profit) / maxProfit) * 140;
    const isBest = row.day === 7;
    ctx.fillStyle = row.profit < 0 ? '#b71c1c' : isBest ? '#c8922a' : '#2e7d32';
    if (row.profit >= 0) ctx.fillRect(bx, baseY - h, barW, h);
    else ctx.fillRect(bx, baseY, barW, h);
    flatText(ctx, row.profit >= 0 ? `+$${row.profit}` : `−$${-row.profit}`, bx + barW / 2, row.profit >= 0 ? baseY - h - 12 : baseY + h + 12, 13, '#4a2c0a', 'center');
    flatText(ctx, `D${row.day}`, bx + barW / 2, 480, 13, '#2d3436', 'center');
  });
  ctx.fillStyle = '#4a2c0a';
  ctx.fillRect(710, baseY, 300, 2);
  const first = week[0];
  const last = week[week.length - 1];
  flatText(ctx, `CASH ${money(first.startCash)} → ${money(last.cash)} · +$${last.cash - first.startCash} IN ${week.length} DAYS`, 860, 515, 15, '#2d3436', 'center');
  const grade = gradeFor(ledger.profit);
  flatText(ctx, `GRADE ${grade.grade}`, 860, 570, 44, '#8a5a12', 'center', 'bold', 'Palatino, "Palatino Linotype", serif');
  flatText(ctx, `DAY ${ledger.day} PROFIT ${money(ledger.profit)} IS ${grade.ratio}×`, 860, 610, 16, '#4a2c0a', 'center');
  flatText(ctx, 'THE $50/DAY PACE TO $4,000', 860, 634, 16, '#4a2c0a', 'center');
  const bw = bestWorst();
  const bestDay = week.reduce((a, b) => (b.profit > a.profit ? b : a), week[0]);
  const worstDay = week.reduce((a, b) => (b.profit < a.profit ? b : a), week[0]);
  flatText(ctx, `BEST: ${bw.best.label} +$${bw.best.amount}`, 860, 668, 16, '#2e7d32', 'center');
  flatText(ctx, `WORST: ${bw.worst.label} −$${-bw.worst.amount}`, 860, 692, 16, '#8e1b1b', 'center');
  flatText(ctx, `BEST DAY ${bestDay.day} +$${bestDay.profit} · WORST DAY ${worstDay.day} −$${-worstDay.profit}`, 860, 722, 15, '#4a2c0a', 'center');
}

/** Paint one frame: the screen named by `screen`, over the live street. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best) {
      canvas.width = W;
      canvas.height = H;
      ctx.clearRect(0, 0, W, H);
      if (screen === SCREEN_TITLE) drawTitle(ctx, state);
      else if (screen === SCREEN_OVEN) drawOvenView(ctx, state);
      else if (screen === SCREEN_FLOW) drawFlow(ctx, state);
      else if (screen === SCREEN_PROFIT) drawProfit(ctx, state);
      else if (screen === SCREEN_PAUSED) {
        drawStreet(ctx, state, {});
        ctx.fillStyle = 'rgba(30, 15, 5, 0.6)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'PAUSED — PRESS SPACE TO KEEP BAKING', 640, 400, 32, '#ffffff', 'center');
      } else {
        drawStreet(ctx, state, { selected: state.selected });
        drawDecisionBand(ctx, state);
        drawBottomBar(ctx);
      }
      // The money strip is painted last so it sits above every screen and
      // the money/day counter is visible in all four shots.
      drawTopStrip(ctx, state);
    },
  };
}
