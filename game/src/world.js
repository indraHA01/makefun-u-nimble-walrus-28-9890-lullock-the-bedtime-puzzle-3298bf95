// The game's rules and state, with no drawing and no browser in it: the dream ring, the charms
// riding it, the three nests waiting in the sky, the dusk that deepens with every charm tucked
// home, and the breathing cue that closes the session. step() advances one fixed step and returns
// what happened as bit flags, so the caller can react (a chime, a spoken line) without the world
// knowing about screens or sound. Nothing here allocates after createWorld returns.

import { BREATH, BREATH_DELAY, CHARMS, DUSK, NESTS, RING } from './config.js';

export const CHARM_RING = 0;
export const CHARM_SETTLING = 1;
export const CHARM_NESTED = 2;

export const EVENT_SETTLE = 1;
export const EVENT_BREATH = 2;
export const EVENT_NIGHT = 4;

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function createWorld(random) {
  const charms = CHARMS.map((charm, index) => ({
    kind: charm.kind,
    color: charm.color,
    slot: (index / CHARMS.length) * Math.PI * 2,
    state: CHARM_RING,
    angle: 0,
    settleFrom: 0,
    settleTo: 0,
    settleT: 0,
    nest: -1,
  }));
  const nests = NESTS.map((nest) => ({ angle: nest.angle, want: nest.want, filledBy: -1 }));
  // A quiet field of stars, placed once, that fades in as the dusk deepens.
  const stars = [];
  for (let index = 0; index < 110; index += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 560,
      r: 0.6 + random() * 1.5,
      twinkle: random() * Math.PI * 2,
      speed: 0.4 + random() * 0.9,
    });
  }
  const clouds = [];
  for (let index = 0; index < 5; index += 1) {
    clouds.push({ x: random() * 1280, y: 60 + random() * 420, w: 180 + random() * 160, speed: 2 + random() * 3 });
  }
  const state = {
    charms,
    nests,
    stars,
    clouds,
    ringAngle: 0,
    ringVel: 0,
    dusk: 0,
    duskTarget: 0,
    phase: 'play',
    breathT: 0,
    breathIndex: 0,
    breathDelay: 0,
    elapsed: 0,
  };

  function reset() {
    for (let index = 0; index < charms.length; index += 1) {
      charms[index].state = CHARM_RING;
      charms[index].angle = charms[index].slot;
      charms[index].settleT = 0;
      charms[index].nest = -1;
    }
    for (const nest of nests) nest.filledBy = -1;
    state.ringAngle = 0;
    state.ringVel = 0;
    state.dusk = 0;
    state.duskTarget = 0;
    state.phase = 'play';
    state.breathT = 0;
    state.breathIndex = 0;
    state.breathDelay = 0;
    state.elapsed = 0;
  }

  /** Where a charm on the ring is right now, in sky angles. */
  function charmAngle(charm) {
    return wrapAngle(state.ringAngle + charm.slot);
  }

  function nestedCount() {
    let count = 0;
    for (const nest of nests) if (nest.filledBy !== -1) count += 1;
    return count;
  }

  /**
   * One fixed step. `turn` is -1, 0 or 1 (the direction the player turns the ring); `dragAngle`
   * is a sky angle the player is dragging the ring toward, or null. The ring never turns faster
   * than its slow cap, however the player asks.
   */
  function step(dt, turn, dragAngle) {
    let events = 0;
    state.elapsed += dt;

    if (state.phase === 'play') {
      // Ease the ring toward the speed the player asks for, then turn it, slowly.
      let targetVel = turn * RING.maxSpeed * 0.7;
      if (dragAngle !== null && dragAngle !== undefined) {
        const diff = wrapAngle(dragAngle - state.ringAngle);
        targetVel = Math.max(-RING.maxSpeed, Math.min(RING.maxSpeed, diff * 2.2));
      }
      const blend = Math.min(1, RING.ease * dt);
      state.ringVel += (targetVel - state.ringVel) * blend;
      state.ringAngle = wrapAngle(state.ringAngle + state.ringVel * dt);

      for (const charm of charms) {
        if (charm.state === CHARM_RING) {
          charm.angle = charmAngle(charm);
        } else if (charm.state === CHARM_SETTLING) {
          charm.settleT += dt / RING.settleSeconds;
          const t = Math.min(1, charm.settleT);
          charm.angle = wrapAngle(charm.settleFrom + wrapAngle(charm.settleTo - charm.settleFrom) * smooth(t));
          if (t >= 1) {
            charm.state = CHARM_NESTED;
            charm.angle = charm.settleTo;
            state.duskTarget = Math.min(1, state.duskTarget + DUSK.perNest);
            events |= EVENT_SETTLE;
            if (nestedCount() === nests.length) state.breathDelay = BREATH_DELAY;
          }
        }
      }

      // A charm drifting close to the nest that wants it begins to settle home.
      for (let n = 0; n < nests.length; n += 1) {
        const nest = nests[n];
        if (nest.filledBy !== -1) continue;
        for (let c = 0; c < charms.length; c += 1) {
          const charm = charms[c];
          if (charm.state !== CHARM_RING || charm.kind !== nest.want) continue;
          if (Math.abs(wrapAngle(charm.angle - nest.angle)) < RING.settleWindow) {
            charm.state = CHARM_SETTLING;
            charm.settleFrom = charm.angle;
            charm.settleTo = nest.angle;
            charm.settleT = 0;
            charm.nest = n;
            nest.filledBy = c;
            break;
          }
        }
      }

      if (state.breathDelay > 0) {
        state.breathDelay -= dt;
        if (state.breathDelay <= 0) {
          state.phase = 'breathing';
          state.breathT = 0;
          state.breathIndex = 0;
          events |= EVENT_BREATH;
        }
      }
    } else if (state.phase === 'breathing') {
      // One breath is an inhale and an exhale; three breaths, then the night.
      state.breathT += dt;
      const breathLength = BREATH.inSeconds + BREATH.outSeconds;
      if (state.breathT >= breathLength) {
        state.breathT -= breathLength;
        state.breathIndex += 1;
        if (state.breathIndex >= BREATH.count) {
          state.phase = 'night';
          events |= EVENT_NIGHT;
        }
      }
    }

    // The dusk deepens gradually, never in a jump, whatever filled the nests.
    if (state.dusk < state.duskTarget) {
      state.dusk = Math.min(state.duskTarget, state.dusk + DUSK.easePerSecond * dt);
    }
    for (const cloud of clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - cloud.w > 1280) cloud.x = -cloud.w;
    }
    return events;
  }

  reset();
  return { state, reset, step, nestedCount };
}
