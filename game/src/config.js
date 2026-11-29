// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// Lullock dims as it goes: `dusk` runs 0 (evening) to 1 (night) and every colour, light and
// sound in the game is a blend between its evening value and its night value.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The dream ring: its centre, its radius, and how fast it is ever allowed to turn. */
export const RING = {
  x: 640,
  y: 385,
  radius: 195,
  /** Fastest the ring ever turns, radians a second: a slow, sleepy turn. */
  maxSpeed: 0.5,
  /** How quickly the ring eases toward the speed the player asks for. */
  ease: 4.0,
  /** A charm within this many radians of its nest begins to settle into it. */
  settleWindow: 0.14,
  /** Seconds a settling charm takes to drift home. */
  settleSeconds: 0.9,
};

/** The charms riding the ring, in ring order. The first three are the ones with nests. */
export const CHARMS = [
  { kind: 'star', color: '#ffd98a' },
  { kind: 'droplet', color: '#9cc8e8' },
  { kind: 'moon', color: '#e8ecff' },
  { kind: 'shell', color: '#f2b8c6' },
  { kind: 'feather', color: '#a8d8c8' },
  { kind: 'key', color: '#d8c08a' },
  { kind: 'leaf', color: '#a8c89a' },
  { kind: 'bell', color: '#e8b8f0' },
];

/** The nests, fixed to the sky: each one waits for one charm, named by its kind. */
export const NESTS = [
  { angle: -Math.PI / 2, want: 'star' },
  { angle: (Math.PI * 5) / 6, want: 'moon' },
  { angle: Math.PI / 6, want: 'feather' },
];

/** Seconds of quiet between the last charm settling and the breathing cue. */
export const BREATH_DELAY = 1.6;
/** One slow breath: seconds in, seconds out. Three breaths close the session. */
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };

/** How much of the sky darkens with each nest filled, and how fast the dark catches up. */
export const DUSK = { perNest: 1 / 3, easePerSecond: 0.18 };

/** Sound: the pad's volume at evening and at night, and the chime notes, one per nest. */
export const AUDIO = {
  padEvening: 0.16,
  padNight: 0.05,
  chimeNotes: [523.25, 659.25, 783.99],
};

export const PALETTE = {
  backdrop: '#141a33',
  // Sky gradient, evening -> night.
  skyTopEvening: '#3d4a78',
  skyTopNight: '#070b1c',
  skyBottomEvening: '#7a6a8a',
  skyBottomNight: '#131a36',
  // The moon at the ring's heart, evening -> night.
  moonEvening: '#f5eeda',
  moonNight: '#b9bdd4',
  ringLine: '#8b93b8',
  nestRing: '#cfd6f2',
  text: '#ece7da',
  muted: '#a9aec9',
  panel: '#1c2342',
  // A settled charm's halo.
  halo: '#ffe9b0',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
