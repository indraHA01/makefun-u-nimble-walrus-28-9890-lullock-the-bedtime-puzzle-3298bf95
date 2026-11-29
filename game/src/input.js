// Keyboard and pointer input. Held keys give a turning direction; a drag turns the ring toward
// the pointer's angle around the ring's centre; one-shot presses (start, pause, mute, restart)
// are queued as bit flags and taken once by the loop, so a press between two frames is never lost
// and never counted twice.

import { RING } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);

export function createInput(canvas, toField) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let dragAngle = null;

  /** The pointer's angle around the ring's centre, in field coordinates. */
  function pointerAngle(event) {
    const point = toField(event.clientX, event.clientY);
    return Math.atan2(point.y - RING.y, point.x - RING.x);
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragAngle = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    dragAngle = pointerAngle(event);
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointermove', (event) => {
    if (dragging) dragAngle = pointerAngle(event);
  });
  window.addEventListener('pointerup', () => {
    dragging = false;
    dragAngle = null;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The sky angle the player is dragging the ring toward, or null when not dragging. */
    drag() {
      return dragAngle;
    },
    /** True while the player is holding the ring with the pointer. */
    isDragging() {
      return dragging;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
