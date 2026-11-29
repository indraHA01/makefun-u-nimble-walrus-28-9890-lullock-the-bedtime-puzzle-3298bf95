// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from a
// fresh world for a fixed number of steps, steered by a simple autopilot (turn the ring toward the
// nearest nest that still waits for its charm), so the frame is what a short session really looks
// like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { CHARM_RING, EVENT_SETTLE } from './world.js';
import { SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_EXTRA_SECONDS = 6;
const LIMIT_SECONDS = 600;

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

/** Turn toward the nearest nest still waiting: the sign of the smallest angular gap. */
function autopilot(state) {
  let best = 0;
  let bestGap = Infinity;
  for (const nest of state.nests) {
    if (nest.filledBy !== -1) continue;
    for (const charm of state.charms) {
      if (charm.state !== CHARM_RING || charm.kind !== nest.want) continue;
      const gap = Math.abs(wrapAngle(nest.angle - charm.angle));
      if (gap < bestGap) {
        bestGap = gap;
        best = wrapAngle(nest.angle - charm.angle) >= 0 ? 1 : -1;
      }
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // The title screen: the ring drifts slowly on its own for a few seconds.
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0.3, null);
    return { screen: SCREEN_TITLE };
  }
  const limit = LIMIT_SECONDS / STEP;
  if (name === 'play') {
    // Play until the first charm settles home, then a little longer, so the frame shows the
    // room already one shade darker and the ring mid-turn.
    let settled = false;
    let extra = 0;
    for (let index = 0; index < limit; index += 1) {
      const events = world.step(STEP, autopilot(world.state), null);
      if (events & EVENT_SETTLE) settled = true;
      if (settled) {
        extra += STEP;
        if (extra >= PLAY_EXTRA_SECONDS) break;
      }
      if (world.state.phase !== 'play') break;
    }
    return { screen: SCREEN_PLAY };
  }
  // The end scene: play until the breathing cue begins, then rest two seconds into the first inhale.
  for (let index = 0; index < limit; index += 1) {
    world.step(STEP, autopilot(world.state), null);
    if (world.state.phase === 'breathing') break;
  }
  while (world.state.phase === 'breathing' && world.state.breathT < 2) {
    world.step(STEP, 0, null);
  }
  return { screen: SCREEN_PLAY };
}
