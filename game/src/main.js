// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and night. There is no score, no timer and no
// fail state: a session is one slow rotating puzzle that dims and quiets, then ends on a short
// breathing cue.
//
// ?seed=N fixes the star field and the clouds. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BREATH, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH, EVENT_NIGHT, EVENT_SETTLE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_NIGHT, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const WHISPERS = [
  'the star is home — the room grows darker',
  'the moon is home — the room grows darker still',
  'the feather is home — the room is nearly night',
];

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      window.__shotState = {
        screen: scene.screen,
        nested: world.nestedCount(),
        dusk: Math.round(world.state.dusk * 100) / 100,
        phase: world.state.phase,
        breathT: Math.round(world.state.breathT * 10) / 10,
      };
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let lastBreath = -1;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each settle.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.begin();
    world.reset();
    accumulator = 0;
    lastBreath = -1;
    screen = SCREEN_PLAY;
    announce('Playing. Turn the ring slowly, and tuck the star, the moon and the feather into their nests.');
  }

  function endSession() {
    screen = SCREEN_NIGHT;
    announce('Good night. The session is over.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound hushed.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_NIGHT || screen === SCREEN_PAUSED)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_NIGHT) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused. The night will wait for you.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen's backdrop: the ring drifts on its own, the moon half-asleep.
      world.step(STEP, 0.3, null);
      return;
    }
    const events = world.step(STEP, input.direction(), input.drag());
    if (events & EVENT_SETTLE) {
      const nested = world.nestedCount();
      audio.chime(nested - 1);
      audio.setDusk(world.state.duskTarget);
      renderer.setWhisper(WHISPERS[nested - 1], world.state.elapsed);
      announce(`${WHISPERS[nested - 1]}.`);
    }
    if (events & EVENT_BREATH) {
      lastBreath = 0;
      audio.breath(BREATH.inSeconds);
      announce('All three charms are home. Breathe in… and out…');
    }
    if (events & EVENT_NIGHT) endSession();
    if (world.state.phase === 'breathing' && world.state.breathIndex !== lastBreath) {
      lastBreath = world.state.breathIndex;
      if (lastBreath < BREATH.count) audio.breath(BREATH.inSeconds);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen);
  }

  // Leaving the tab pauses a running session rather than letting the ring turn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // A handle for local play-testing: the screen and the world's state, read-only from outside.
  window.__lullock = {
    get screen() {
      return screen;
    },
    get state() {
      return world.state;
    },
  };

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
