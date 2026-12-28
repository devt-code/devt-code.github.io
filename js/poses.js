// How the tiny me stands, runs, cheers and faints.
// There are no pictures: a pose is a few numbers, and the body is drawn from them on every frame.

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
const bump = (k) => Math.sin(Math.PI * clamp(k, 0, 1)); // from 0 up to 1 and back down

// Everything is measured from the spot between its feet. Up is negative, and it looks right.
const STAND = {
  hx: 0, // hips
  hy: -23.6,
  lean: 0, // how far the back and the head tilt, in radians
  nod: 0,
  x: 0, // moves the whole body
  y: 0,
  spin: 0, // turns it, in degrees
  f1x: 4, // front foot, and its tilt
  f1y: 0,
  f1a: 0,
  f2x: -4, // back foot
  f2y: 0,
  f2a: 0,
  h1x: 7.5, // front hand
  h1y: -21,
  h2x: -7.5, // back hand, and which way that elbow bends
  h2y: -21,
  b2: 1,
};

// Where a foot is while running. Going from 0 to 1 is one full stride.
function foot(stride) {
  const p = stride - Math.floor(stride);
  if (p < 0.42) {
    const s = p / 0.42; // on the ground, going back under the body
    return { x: mix(12.5, -12.5, s), y: 0, tilt: mix(-0.25, 0.35, s) };
  }
  const s = (p - 0.42) / 0.58; // in the air, swinging forward
  return { x: mix(-12.5, 12.5, ease(s)), y: -Math.sin(Math.PI * s ** 0.8) * 12, tilt: mix(1.1, -0.35, s) };
}

// Each pose gets t (seconds so far), q (how much of it is done, from 0 to 1), and the step it's for.
// Whatever a pose leaves out stays as it is in STAND.
const POSES = {
  stand(t) {
    const breath = Math.sin(t * 2.4);
    return { hy: -23.6 + breath * 0.35, h1y: -21 + breath * 0.5, h2y: -21 + breath * 0.5 };
  },
  run(t, q, { strides }) {
    const turn = strides * 2 * Math.PI;
    const front = foot(strides);
    const back = foot(strides + 0.5);
    return {
      lean: 0.26,
      nod: -0.12,
      hy: -21.6 - Math.cos(turn * 2 + 0.6) * 1.3,
      f1x: front.x,
      f1y: front.y,
      f1a: front.tilt,
      f2x: back.x,
      f2y: back.y,
      f2a: back.tilt,
      h1x: 5 - Math.cos(turn) * 11,
      h1y: -26,
      h2x: 5 + Math.cos(turn) * 11,
      h2y: -26,
    };
  },
  ready(t, q, { air }) {
    if (air) {
      return {
        lean: 0.1,
        h1x: 14,
        h1y: -44,
        h2x: -13,
        h2y: -44,
        f1x: 6,
        f1y: -5,
        f1a: 0.5,
        f2x: -5,
        f2y: -7,
        f2a: 0.8,
      };
    }
    return { hy: -21, lean: 0.12, h1x: 11, h1y: -31, h2x: -8, h2y: -29, f1x: 6, f2x: -6 };
  },

  // Jumps.
  hop(t, q, { low }) {
    const h = bump(q) * (low ? 0.4 : 1);
    return {
      y: -h * 22,
      h1x: 7 + h * 8,
      h1y: -21 - h * 26,
      h2x: -7 - h * 8,
      h2y: -21 - h * 26,
      f1x: 5,
      f1y: h * 3,
      f1a: h * 0.7,
      f2x: -5,
      f2y: h,
      f2a: h * 0.7,
    };
  },
  leap(t, q) {
    const h = bump(q);
    return {
      lean: 0.14,
      h1x: 13,
      h1y: -26 - h * 18,
      h2x: -13,
      h2y: -26 - h * 18,
      f1x: 7,
      f1y: -h * 5,
      f1a: -0.2,
      f2x: -6,
      f2y: -h * 8,
      f2a: h * 0.8,
    };
  },
  grab(t, q, { high }) {
    const h = bump((q - 0.2) / 0.7);
    return {
      hy: -23.6 + (q < 0.2 ? 5 : 0),
      y: -h * high,
      nod: -0.25,
      h1x: 14.5,
      h1y: -55,
      h2x: -9,
      h2y: -28,
      f1x: 3,
      f1y: h * 3,
      f1a: h * 0.8,
      f2x: -6,
      f2y: h * 2,
      f2a: h * 0.8,
    };
  },
  cheer(t, q) {
    const h = Math.abs(Math.sin(q * Math.PI * 2));
    return {
      y: -h * 13,
      nod: -0.1,
      h1x: 15,
      h1y: -55,
      h2x: -15,
      h2y: -55,
      f1x: 5 + h * 2,
      f1y: h * 3,
      f1a: h * 0.6,
      f2x: -5 - h * 2,
      f2y: h * 3,
      f2a: h * 0.6,
    };
  },

  // Work.
  kick(t, q) {
    if (q < 0.36) return { lean: 0.16, hx: 1, f1x: -12, f1y: -8, f1a: 0.9, h1x: -8, h1y: -28, h2x: 11, h2y: -30 };
    return { lean: -0.34, hx: 1, f1x: 21, f1y: -19, f1a: -0.5, h1x: 10, h1y: -30, h2x: -15, h2y: -33 };
  },
  reach(t, q, { hand }) {
    return { lean: 0.14, h1x: hand[0], h1y: hand[1] };
  },
  show(t) {
    return { lean: -0.04, nod: -0.26, h1x: 11, h1y: -56 + Math.sin(t * 5) * 0.6 };
  },
  pull() {
    return { lean: -0.44, hx: -4, hy: -19, f1x: 9, f1a: -0.3, f2x: -10, h1x: 13, h1y: -36, h2x: 12, h2y: -33 };
  },
  toss(t, q) {
    if (q < 0.3) return { lean: 0.1, hy: -20, h1x: 14, h1y: -26, h2x: 11, h2y: -24 };
    return { lean: -0.06, hy: -24, h1x: 14, h1y: -53, h2x: 9, h2y: -54 };
  },
  chuck(t, q) {
    if (q < 0.3) return { lean: 0.1, hy: -20, h1x: 14, h1y: -25, h2x: 11, h2y: -23 };
    return { lean: -0.36, nod: -0.2, h1x: -3, h1y: -57, h2x: -15, h2y: -52, f1x: 8, f1a: -0.3 };
  },
  haul(t) {
    const s = Math.sin(t * 17);
    return { lean: -0.12, h1x: 13, h1y: -42 + s * 12, h2x: 12.5, h2y: -42 - s * 12, hy: -22.5 - s };
  },
  dig(t) {
    const s = Math.sin(t * 24);
    return { y: 23 + Math.sin(t * 21) * 2, lean: 0.4, nod: 0.5, h1x: 9 + s * 5, h1y: -17, h2x: 2 - s * 5, h2y: -17 };
  },
  write(t) {
    return { lean: 0.12, h1x: 20 + Math.sin(t * 34) * 2.4, h1y: -37 + Math.cos(t * 27) * 3.6 };
  },

  // Feelings.
  think(t) {
    return { lean: -0.04, nod: 0.22, h1x: 5.5, h1y: -43 + Math.sin(t * 13) * 0.9, h2x: 6, h2y: -27 };
  },
  shrug() {
    return { hy: -23.2, nod: 0.24, h1x: 17, h1y: -38, h2x: -17, h2y: -38, b2: -1 };
  },
  wave(t) {
    return { lean: -0.03, nod: 0.06, h1x: 14.5 + Math.sin(t * 11) * 4.5, h1y: -54 };
  },
  blown(t) {
    return {
      lean: -0.38,
      x: -14,
      nod: -0.2,
      h1x: 9 + Math.sin(t * 31),
      h1y: -50 + Math.sin(t * 40) * 2,
      h2x: -16,
      h2y: -44 + Math.cos(t * 37) * 2,
      f1x: 9,
      f1a: -0.35,
      f2x: -7,
    };
  },
  dance(t) {
    const s = Math.sin(t * 7.2);
    const c = Math.abs(Math.cos(t * 7.2));
    return {
      hy: -21 - c * 2,
      hx: s * 2.6,
      lean: -s * 0.12,
      nod: s * 0.24,
      h1x: 13 + s * 2,
      h1y: s > 0 ? -53 : -34,
      h2x: -13 + s * 2,
      h2y: s > 0 ? -34 : -53,
      f1x: 6,
      f1y: s > 0.4 ? -3 : 0,
      f1a: s > 0.4 ? -0.4 : 0,
      f2x: -6,
      f2y: s < -0.4 ? -3 : 0,
      f2a: s < -0.4 ? 0.4 : 0,
    };
  },
  sing() {
    return { lean: 0.08, nod: -0.06, h1x: 14, h1y: -43, h2x: -8, h2y: -25 };
  },
  belt(t) {
    return {
      lean: -0.2,
      nod: -0.34,
      h1x: 12,
      h1y: -45,
      h2x: -17,
      h2y: -47 + Math.sin(t * 16) * 1.6,
      b2: -1,
      f1x: 7,
      f2x: -6,
    };
  },
  bow() {
    return { lean: 1.05, hx: -5, nod: 0.3, h1x: 9, h1y: -24, h2x: -15, h2y: -27 };
  },

  // Drama.
  swoon() {
    return { lean: -0.2, nod: -0.4, h1x: 2, h1y: -57, h2x: -14, h2y: -30 };
  },
  faint(t, q) {
    const k = q < 0.78 ? (q / 0.78) ** 2 : 1 - bump((q - 0.78) / 0.22) * 0.06;
    return { spin: -82 * k, y: -3.5 * k, nod: -0.2, h1x: 13, h1y: -50, h2x: -11, h2y: -48, f1x: 6, f2x: -3 };
  },
  flat(t) {
    return {
      spin: -82,
      y: -3.5,
      nod: -0.1,
      h1x: 5,
      h1y: -58,
      h2x: -4,
      h2y: -58,
      f1x: 3,
      f1a: 0.2,
      f2x: -3,
      f2a: 0.2,
      hy: -23.6 + Math.sin(t * 1.6) * 0.5,
    };
  },
  rise(t, q) {
    const k = 1 - ease(q);
    return { spin: -82 * k, y: -3.5 * k, h1x: 13, h1y: -32, h2x: -10, h2y: -30 };
  },

  // Nothing to do.
  sit(t) {
    return {
      hy: -4.6,
      hx: -5,
      lean: 0.06,
      nod: 0.32,
      f1x: 14,
      f1a: -0.5,
      f2x: 10.5,
      f2a: -0.5,
      h1x: 8.5,
      h1y: -20 + Math.sin(t * 25) * 0.6,
      h2x: 9,
      h2y: -19 + Math.cos(t * 19) * 0.6,
    };
  },
  sleep(t) {
    return POSES.flat(t);
  },
};

// Other poses are eased into. In these, the jump or the fall has its own curve, so it's kept as it is.
const SHARP = new Set(['hop', 'grab', 'cheer', 'faint', 'rise']);
