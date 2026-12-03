// Keyboard and clicks: Space starts, 1-4 pick an oven, up/down change
// the batch size, L loads the oven, F halves the stale croissants, R rests
// the baker, B opens the oven view, N ends the day, P pauses.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_OVEN_VIEW = 4;
export const ACTION_NEXT_DAY = 8;
export const ACTION_CUT_STALE = 16;
export const ACTION_LOAD_OVEN = 32;
export const ACTION_REST_BAKER = 64;

/** Wire the canvas up. Returns the drained input for one frame. */
export function createInput(canvas) {
  let actions = 0;
  let batchDelta = 0;
  let selected = 0;
  const clicks = [];

  function press(action) {
    actions |= action;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.key) {
      case ' ':
      case 'Enter':
        press(ACTION_CONFIRM);
        event.preventDefault();
        break;
      case 'p':
      case 'P':
        press(ACTION_PAUSE);
        break;
      case 'b':
      case 'B':
        press(ACTION_OVEN_VIEW);
        break;
      case 'n':
      case 'N':
        press(ACTION_NEXT_DAY);
        break;
      case 'f':
      case 'F':
        press(ACTION_CUT_STALE);
        break;
      case 'l':
      case 'L':
        press(ACTION_LOAD_OVEN);
        break;
      case 'r':
      case 'R':
        press(ACTION_REST_BAKER);
        break;
      case 'ArrowUp':
        batchDelta += 1;
        event.preventDefault();
        break;
      case 'ArrowDown':
        batchDelta -= 1;
        event.preventDefault();
        break;
      case '1':
      case '2':
      case '3':
      case '4':
        selected = Number(event.key) - 1;
        break;
      default:
        break;
    }
  });

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    });
  });

  return {
    /** The actions pressed since the last frame (cleared on read). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The batch-size change since the last frame (cleared on read). */
    takeBatchDelta() {
      const taken = batchDelta;
      batchDelta = 0;
      return taken;
    },
    /** The clicks since the last frame (cleared on read). */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** The oven the number keys picked. */
    selectedOven() {
      return selected;
    },
    /** Pick an oven from a click. */
    selectOven(i) {
      selected = i;
    },
  };
}
