// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Everything
// is drawn in code — a gradient night sky, a crescent moon, the dream ring and its charms, the
// nests, the breathing circle — in a low-contrast palette that stays readable as the dusk deepens.

import { BREATH, CHARMS, FIELD, FONT, FONT_SANS, PALETTE, RING } from './config.js';
import { CHARM_NESTED, CHARM_RING, CHARM_SETTLING } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_NIGHT = 'night';

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

function rgba(hex, alpha) {
  const c = hexToRgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}

/** One charm's glyph, drawn in its own colour: star, droplet, moon, shell, feather, key, leaf, bell. */
function drawCharmGlyph(context, kind, x, y, r, color) {
  context.save();
  context.translate(x, y);
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineWidth = Math.max(1.5, r * 0.09);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  if (kind === 'star') {
    context.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const px = Math.cos(angle) * rad;
      const py = Math.sin(angle) * rad;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
  } else if (kind === 'moon') {
    context.beginPath();
    context.arc(0, 0, r, 0, Math.PI * 2);
    context.arc(r * 0.45, -r * 0.25, r * 0.82, 0, Math.PI * 2);
    context.fill('evenodd');
  } else if (kind === 'droplet') {
    context.beginPath();
    context.moveTo(0, -r);
    context.bezierCurveTo(r * 0.85, -r * 0.1, r * 0.7, r * 0.75, 0, r * 0.75);
    context.bezierCurveTo(-r * 0.7, r * 0.75, -r * 0.85, -r * 0.1, 0, -r);
    context.fill();
  } else if (kind === 'shell') {
    context.beginPath();
    context.arc(0, r * 0.2, r * 0.85, Math.PI, 0);
    context.closePath();
    context.fill();
    context.beginPath();
    for (let i = -2; i <= 2; i += 1) {
      context.moveTo(0, r * 0.2);
      context.lineTo(Math.sin((i * Math.PI) / 5) * r * 0.85, r * 0.2 - Math.cos((i * Math.PI) / 5) * r * 0.85);
    }
    context.stroke();
  } else if (kind === 'feather') {
    context.beginPath();
    context.ellipse(0, 0, r * 0.42, r * 0.95, 0.5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(-r * 0.35, r * 0.85);
    context.lineTo(r * 0.45, -r * 0.8);
    context.stroke();
  } else if (kind === 'key') {
    context.beginPath();
    context.arc(-r * 0.25, -r * 0.25, r * 0.42, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(r * 0.05, r * 0.05);
    context.lineTo(r * 0.8, r * 0.8);
    context.moveTo(r * 0.55, r * 0.55);
    context.lineTo(r * 0.85, r * 0.3);
    context.moveTo(r * 0.72, r * 0.72);
    context.lineTo(r * 0.95, r * 0.5);
    context.stroke();
  } else if (kind === 'leaf') {
    context.beginPath();
    context.moveTo(0, -r);
    context.bezierCurveTo(r * 0.9, -r * 0.3, r * 0.7, r * 0.8, 0, r);
    context.bezierCurveTo(-r * 0.7, r * 0.8, -r * 0.9, -r * 0.3, 0, -r);
    context.fill();
    context.beginPath();
    context.moveTo(0, -r * 0.8);
    context.lineTo(0, r * 0.85);
    context.stroke();
  } else if (kind === 'bell') {
    context.beginPath();
    context.moveTo(0, -r * 0.7);
    context.bezierCurveTo(r * 0.75, -r * 0.7, r * 0.8, r * 0.35, r * 0.95, r * 0.6);
    context.lineTo(-r * 0.95, r * 0.6);
    context.bezierCurveTo(-r * 0.8, r * 0.35, -r * 0.75, -r * 0.7, 0, -r * 0.7);
    context.fill();
    context.beginPath();
    context.arc(0, r * 0.85, r * 0.18, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, cssScale: 1, cssX: 0, cssY: 0 };
  let whisper = '';
  let whisperUntil = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
    view.cssScale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    view.cssX = (rect.width - FIELD.width * view.cssScale) / 2;
    view.cssY = (rect.height - FIELD.height * view.cssScale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  /** Client (pointer) coordinates into playfield coordinates, honouring the letterbox. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.cssX) / view.cssScale,
      y: (clientY - rect.top - view.cssY) / view.cssScale,
    };
  }

  function drawSky(state) {
    const dusk = state.dusk;
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.skyTopEvening, PALETTE.skyTopNight, dusk));
    gradient.addColorStop(1, mix(PALETTE.skyBottomEvening, PALETTE.skyBottomNight, dusk));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars fade in as the dusk deepens, each twinkling at its own slow pace.
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.elapsed * star.speed + star.twinkle);
      context.fillStyle = `rgba(232,236,255,${(0.25 + 0.65 * dusk) * twinkle})`;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    // Clouds drift by, barely there, and thinner as the night comes on.
    context.fillStyle = `rgba(205,210,235,${0.055 * (1 - dusk * 0.6)})`;
    for (const cloud of state.clouds) {
      context.beginPath();
      context.ellipse(cloud.x, cloud.y, cloud.w / 2, cloud.w / 7, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(cloud.x + cloud.w / 4, cloud.y - cloud.w / 16, cloud.w / 3.2, cloud.w / 9, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** The sleepy moon at the ring's heart: a crescent whose eye closes as the dusk deepens. */
  function drawMoon(state) {
    const dusk = state.dusk;
    const x = RING.x;
    const y = RING.y;
    const r = 62;
    const halo = context.createRadialGradient(x, y, r * 0.4, x, y, r * 2.6);
    halo.addColorStop(0, rgba(PALETTE.halo, 0.16 * (1 - dusk * 0.55)));
    halo.addColorStop(1, rgba(PALETTE.halo, 0));
    context.fillStyle = halo;
    context.beginPath();
    context.arc(x, y, r * 2.6, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = mix(PALETTE.moonEvening, PALETTE.moonNight, dusk);
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.arc(x + r * 0.48, y - r * 0.22, r * 0.84, 0, Math.PI * 2);
    context.fill('evenodd');
    // A closed eye, drawn as the moon grows sleepy.
    if (dusk > 0.05) {
      context.strokeStyle = rgba('#3a3f5e', 0.55 * Math.min(1, dusk * 2));
      context.lineWidth = 3;
      context.lineCap = 'round';
      context.beginPath();
      context.arc(x - r * 0.28, y - r * 0.05, r * 0.22, Math.PI * 0.15, Math.PI * 0.85);
      context.stroke();
    }
  }

  /** The dream ring itself: a thin circle with a soft bead at each charm's slot. */
  function drawRing(state) {
    const dusk = state.dusk;
    const alpha = 0.5 - dusk * 0.22;
    context.strokeStyle = rgba(PALETTE.ringLine, alpha);
    context.lineWidth = 2;
    context.beginPath();
    context.arc(RING.x, RING.y, RING.radius, 0, Math.PI * 2);
    context.stroke();
    for (let slot = 0; slot < CHARMS.length; slot += 1) {
      const angle = state.ringAngle + (slot / CHARMS.length) * Math.PI * 2;
      const x = RING.x + Math.cos(angle) * RING.radius;
      const y = RING.y + Math.sin(angle) * RING.radius;
      context.fillStyle = rgba(PALETTE.ringLine, alpha * 0.8);
      context.beginPath();
      context.arc(x, y, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** The nests: glowing rings at fixed places in the sky, each holding the ghost of the charm it waits for. */
  function drawNests(state) {
    const dusk = state.dusk;
    for (const nest of state.nests) {
      const x = RING.x + Math.cos(nest.angle) * RING.radius;
      const y = RING.y + Math.sin(nest.angle) * RING.radius;
      const filled = nest.filledBy !== -1;
      const pulse = 0.32 + 0.14 * Math.sin(state.elapsed * 0.9 + nest.angle * 3);
      context.strokeStyle = rgba(filled ? PALETTE.halo : PALETTE.nestRing, filled ? 0.85 : pulse);
      context.lineWidth = filled ? 2.5 : 1.8;
      context.beginPath();
      context.arc(x, y, 36, 0, Math.PI * 2);
      context.stroke();
      if (!filled) {
        context.globalAlpha = 0.22;
        drawCharmGlyph(context, nest.want, x, y, 17, PALETTE.nestRing);
        context.globalAlpha = 1;
      }
    }
  }

  /** The charms: riding the ring, drifting home while settling, glowing in their nests. */
  function drawCharms(state) {
    for (const charm of state.charms) {
      const x = RING.x + Math.cos(charm.angle) * RING.radius;
      const y = RING.y + Math.sin(charm.angle) * RING.radius;
      const nested = charm.state === CHARM_NESTED;
      const settling = charm.state === CHARM_SETTLING;
      if (nested || settling) {
        const glow = context.createRadialGradient(x, y, 4, x, y, 58);
        glow.addColorStop(0, rgba(PALETTE.halo, nested ? 0.35 : 0.22));
        glow.addColorStop(1, rgba(PALETTE.halo, 0));
        context.fillStyle = glow;
        context.beginPath();
        context.arc(x, y, 58, 0, Math.PI * 2);
        context.fill();
      }
      const bob = charm.state === CHARM_RING ? Math.sin(state.elapsed * 0.8 + charm.slot * 4) * 2 : 0;
      drawCharmGlyph(context, charm.kind, x, y + bob, nested ? 20 : 17, charm.color);
    }
  }

  /** The closing breathing cue: one slow circle swelling in and shrinking out. */
  function drawBreathing(state) {
    const breathLength = BREATH.inSeconds + BREATH.outSeconds;
    const inPhase = state.breathT < BREATH.inSeconds;
    const phaseT = inPhase
      ? state.breathT / BREATH.inSeconds
      : (state.breathT - BREATH.inSeconds) / BREATH.outSeconds;
    const ease = phaseT * phaseT * (3 - 2 * phaseT);
    const radius = inPhase ? 64 + ease * 82 : 146 - ease * 82;
    const dusk = state.dusk;
    context.fillStyle = `rgba(10,14,32,${0.42 + dusk * 0.18})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const glow = context.createRadialGradient(RING.x, RING.y, radius * 0.4, RING.x, RING.y, radius * 1.5);
    glow.addColorStop(0, rgba(PALETTE.halo, 0.14));
    glow.addColorStop(1, rgba(PALETTE.halo, 0));
    context.fillStyle = glow;
    context.beginPath();
    context.arc(RING.x, RING.y, radius * 1.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = rgba(PALETTE.nestRing, 0.75);
    context.lineWidth = 2;
    context.beginPath();
    context.arc(RING.x, RING.y, radius, 0, Math.PI * 2);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(inPhase ? 'breathe in…' : 'breathe out…', RING.x, RING.y + 8, 30, rgba(PALETTE.text, 0.92), 'center', FONT);
    // Three small dots: the breaths already taken.
    for (let i = 0; i < BREATH.count; i += 1) {
      const done = i < state.breathIndex || (i === state.breathIndex && !inPhase && phaseT > 0.98);
      context.fillStyle = rgba(PALETTE.halo, done ? 0.9 : 0.3);
      context.beginPath();
      context.arc(RING.x - (BREATH.count - 1) * 14 + i * 28, RING.y + 118, 5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 34 + 66;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = rgba(PALETTE.panel, 0.92);
    context.fillRect(x, y, width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 46, PALETTE.text, 'center', FONT);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 130 + index * 34, 21, PALETTE.muted, 'center', FONT_SANS);
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.halo, 'center', FONT_SANS);
  }

  /** Three small moons at the top: the nests already filled, glowing. */
  function drawProgress(state) {
    const filled = state.nests.filter((nest) => nest.filledBy !== -1).length;
    for (let i = 0; i < state.nests.length; i += 1) {
      const x = FIELD.width / 2 - (state.nests.length - 1) * 16 + i * 32;
      context.fillStyle = rgba(i < filled ? PALETTE.halo : PALETTE.nestRing, i < filled ? 0.95 : 0.35);
      context.beginPath();
      context.arc(x, 30, 7, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawTitle(state) {
    drawSky(state);
    drawMoon(state);
    drawRing(state);
    drawNests(state);
    drawCharms(state);
    context.textBaseline = 'alphabetic';
    const fade = 1 - state.dusk * 0.4;
    text('Lullock', FIELD.width / 2, 128, 84, rgba(PALETTE.text, 0.95 * fade), 'center', FONT);
    text('a bedtime puzzle that dims you to sleep', FIELD.width / 2, 176, 24, rgba(PALETTE.muted, 0.9 * fade), 'center', FONT);
    text('Turn the ring slowly. Tuck the star, the moon and the feather', FIELD.width / 2, 640, 21, rgba(PALETTE.text, 0.8 * fade), 'center', FONT_SANS);
    text('into their glowing nests — and the room will grow darker as you do.', FIELD.width / 2, 668, 21, rgba(PALETTE.text, 0.8 * fade), 'center', FONT_SANS);
    text('← → or drag to turn · Space to begin · M to hush the sound', FIELD.width / 2, 700, 18, rgba(PALETTE.muted, 0.75 * fade), 'center', FONT_SANS);
  }

  function drawPlay(state) {
    drawSky(state);
    drawMoon(state);
    if (state.phase === 'breathing') {
      drawBreathing(state);
    } else {
      drawRing(state);
      drawNests(state);
      drawCharms(state);
      drawProgress(state);
      context.textBaseline = 'alphabetic';
      const hintAlpha = Math.max(0, 0.75 - state.dusk * 1.4);
      if (hintAlpha > 0.02) {
        text('turn the ring — slowly — and guide each charm home', FIELD.width / 2, 692, 19, rgba(PALETTE.muted, hintAlpha), 'center', FONT_SANS);
      }
      if (whisper && state.elapsed < whisperUntil) {
        const wAlpha = Math.min(1, (whisperUntil - state.elapsed) / 1.5) * 0.9;
        text(whisper, FIELD.width / 2, 648, 22, rgba(PALETTE.halo, wAlpha), 'center', FONT);
      }
    }
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state);
    } else if (screen === SCREEN_PLAY) {
      drawPlay(state);
    } else if (screen === SCREEN_PAUSED) {
      drawPlay(state);
      drawPanel('Paused', ['The night will wait for you.'], 'Press P to drift on');
    } else if (screen === SCREEN_NIGHT) {
      drawSky(state);
      drawMoon(state);
      drawRing(state);
      drawNests(state);
      drawCharms(state);
      context.textBaseline = 'alphabetic';
      text('Good night.', FIELD.width / 2, 148, 56, rgba(PALETTE.text, 0.95), 'center', FONT);
      text('The moon is asleep. So are the stars. So, soon, are you.', FIELD.width / 2, 196, 22, rgba(PALETTE.muted, 0.9), 'center', FONT);
      text('Press R to drift again', FIELD.width / 2, 668, 20, rgba(PALETTE.halo, 0.85), 'center', FONT_SANS);
    }
  }

  /** A soft line of text that lingers a few seconds, then fades: a settled charm's whisper. */
  function setWhisper(line, now) {
    whisper = line;
    whisperUntil = now + 4;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, setWhisper, toField };
}
