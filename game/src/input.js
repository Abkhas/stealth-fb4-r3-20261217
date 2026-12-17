// Keyboard input: held keys give a direction and toggles; one-shot presses (take, coin, brake,
// dash, confirm, pause) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_TAKE = 4;
export const ACTION_COIN = 8;
export const ACTION_BRAKE = 16;
export const ACTION_DASH = 32;
export const ACTION_RETRY = 64;
export const ACTION_NEXT = 128;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const TAKE = new Set(['KeyE']);
const COIN = new Set(['KeyQ']);
const BRAKE = new Set(['KeyF']);
const DASH = new Set(['ShiftLeft', 'ShiftRight']);
const RETRY = new Set(['KeyR']);
const NEXT = new Set(['KeyN']);

export function createInput() {
  const held = { up: false, down: false, left: false, right: false, sneak: false, dash: false };
  let actions = 0;
  let lastCode = '';

  window.addEventListener('keydown', (event) => {
    lastCode = event.code;
    let used = true;
    if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (event.code === 'ControlLeft' || event.code === 'ControlRight' || event.code === 'KeyC') held.sneak = true;
    else if (DASH.has(event.code)) held.dash = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (TAKE.has(event.code)) { if (!event.repeat) actions |= ACTION_TAKE; }
    else if (COIN.has(event.code)) { if (!event.repeat) actions |= ACTION_COIN; }
    else if (BRAKE.has(event.code)) { if (!event.repeat) actions |= ACTION_BRAKE; }
    else if (RETRY.has(event.code)) { if (!event.repeat) actions |= ACTION_RETRY; }
    else if (NEXT.has(event.code)) { if (!event.repeat) actions |= ACTION_NEXT; }
    else used = false;
    if (used) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
    else if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (event.code === 'ControlLeft' || event.code === 'ControlRight' || event.code === 'KeyC') held.sneak = false;
    else if (DASH.has(event.code)) held.dash = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    for (const key of Object.keys(held)) held[key] = false;
  });

  return {
    /**
     * The step input: direction and sneak are held; the one-shot actions (take, coin, brake)
     * are read without being consumed here: flush() clears them after the caller has handled
     * them, so a press is never lost between the screen logic and the simulation.
     */
    read() {
      const ax = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      const ay = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      return {
        ax,
        ay,
        sneak: held.sneak,
        dash: held.dash,
        coin: (actions & ACTION_COIN) !== 0,
        brake: (actions & ACTION_BRAKE) !== 0,
        take: (actions & ACTION_TAKE) !== 0,
      };
    },
    /** The one-shot actions, without consuming the movement. */
    takeActions() {
      return actions;
    },
    /** Consume the queued one-shot actions. */
    flush() {
      actions = 0;
    },
    /** The code of the most recent key press, so a screen can tell P from Esc. */
    get lastKey() {
      return lastCode;
    },
    held,
  };
}
