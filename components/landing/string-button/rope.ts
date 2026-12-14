/**
 * Adapted from the string-button lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

/**
 * The string, pure and DOM-free. The button's outline is a closed loop of
 * points, and three forces act on each one:
 *
 * - **shape**, a weak spring to the point's own place on the pill, so the loop
 *   remembers that it is a button,
 * - **tension**, the discrete Laplacian of the loop, which pulls every point
 *   toward the middle of its two neighbours. That is a string under tension,
 *   and it is what turns one pulled point into a tent rather than a spike, and
 *   what carries a wobble round the loop as a wave,
 * - **damping**, a plain drag plus a drag on the Laplacian of the velocity,
 *   which takes the short waves out fast and leaves the long wobble ringing.
 *
 * Both springs are measured against the rest shape's own Laplacian, so the
 * pill is the loop's equilibrium and not a rounded blob.
 *
 * The middle of the button is a body of its own on a spring to home, pulled by
 * a share of every shape force. A pulled edge drags the whole button a little
 * toward the hand, and lets it go with a swing.
 */

/** points round the loop: about 3px apart on a desktop button */
export const POINTS = 144;

/** the fixed step the loop is integrated at (s), well inside the tension's limit */
export const DT = 1 / 600;
/** the most steps one frame may run, so a stalled tab does not spin on return */
export const MAX_STEPS = 24;

export interface Tuning {
  /** the spring to the pill (1/s^2) */
  shape: number;
  /** the tension along the string (1/s^2, per point spacing) */
  tension: number;
  /** drag on every point (1/s) */
  drag: number;
  /** drag on the bend of the velocity, for the short waves */
  viscosity: number;
}

/**
 * The wobble. The shape spring alone rings at sqrt(300) rad/s, about 2.8Hz,
 * and the tension is 200 times stiffer, so a pulled point draws a tent about
 * 14 points wide on each side. The fastest wave, sqrt(4 * 60000 + 300)
 * rad/s, is 0.82 of a step's 2 limit at 600Hz.
 */
export const LIVELY: Tuning = {
  shape: 300,
  tension: 60000,
  drag: 4.5,
  viscosity: 110,
};

/** Reduced motion: the same springs, critically damped, so nothing overshoots */
export const CALM: Tuning = {
  shape: 300,
  tension: 60000,
  drag: 2 * Math.sqrt(300),
  viscosity: 120,
};

/** the body's spring home (1/s^2), its drag (1/s), and the share of the loop's pull it feels */
export const BODY = { spring: 160, drag: 14, share: 0.35 };

/** how far a press pulls the loop in, as a share of its size */
export const PRESS = 0.07;
/** the outward kick a released press gives every point (px/s) */
export const POP = 110;

export interface Loop {
  n: number;
  /** each point's rest offset from the body, round the pill */
  rx: Float64Array;
  ry: Float64Array;
  /** the rest shape's own Laplacian, so the pill is the equilibrium */
  lx: Float64Array;
  ly: Float64Array;
  /** each point's outward normal at rest, for presses and kicks */
  nx: Float64Array;
  ny: Float64Array;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  /** the body, its home, and the rest perimeter */
  body: { x: number; y: number; vx: number; vy: number };
  home: { x: number; y: number };
  perimeter: number;
}

/** Spaces n points evenly by arc length round a pill w wide and h tall */
export function pill(
  cx: number,
  cy: number,
  w: number,
  h: number,
  n = POINTS,
): Loop {
  const r = h / 2;
  const straight = Math.max(0, w - h);
  const perimeter = 2 * straight + 2 * Math.PI * r;
  const rx = new Float64Array(n);
  const ry = new Float64Array(n);
  const nx = new Float64Array(n);
  const ny = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    // starts at the top of the right cap and runs clockwise on screen
    const s = (i / n) * perimeter;
    const cap = Math.PI * r;
    let px: number;
    let py: number;
    let ox: number;
    let oy: number;
    if (s < cap) {
      const a = -Math.PI / 2 + s / r;
      ox = Math.cos(a);
      oy = Math.sin(a);
      px = straight / 2 + r * ox;
      py = r * oy;
    } else if (s < cap + straight) {
      px = straight / 2 - (s - cap);
      py = r;
      ox = 0;
      oy = 1;
    } else if (s < 2 * cap + straight) {
      const a = Math.PI / 2 + (s - cap - straight) / r;
      ox = Math.cos(a);
      oy = Math.sin(a);
      px = -straight / 2 + r * ox;
      py = r * oy;
    } else {
      px = -straight / 2 + (s - 2 * cap - straight);
      py = -r;
      ox = 0;
      oy = -1;
    }
    rx[i] = px;
    ry[i] = py;
    nx[i] = ox;
    ny[i] = oy;
  }
  const lx = new Float64Array(n);
  const ly = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n;
    const b = (i + 1) % n;
    lx[i] = rx[a]! + rx[b]! - 2 * rx[i]!;
    ly[i] = ry[a]! + ry[b]! - 2 * ry[i]!;
  }
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = cx + rx[i]!;
    y[i] = cy + ry[i]!;
  }
  return {
    n,
    rx,
    ry,
    lx,
    ly,
    nx,
    ny,
    x,
    y,
    vx: new Float64Array(n),
    vy: new Float64Array(n),
    body: { x: cx, y: cy, vx: 0, vy: 0 },
    home: { x: cx, y: cy },
    perimeter,
  };
}

export interface Hand {
  /** the point the hand holds, or -1 */
  held: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const ax = new Float64Array(POINTS * 2);
const ay = new Float64Array(POINTS * 2);

/**
 * One fixed step. `scale` is the pill's size, 1 at rest and down by `PRESS`
 * under a full press. The held point is pinned to the hand and carries its
 * velocity, so letting go flings it.
 */
export function step(loop: Loop, tune: Tuning, hand: Hand, scale: number) {
  const { n, rx, ry, lx, ly, x, y, vx, vy, body } = loop;
  let pullX = 0;
  let pullY = 0;
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n;
    const b = (i + 1) % n;
    const sx = tune.shape * (body.x + scale * rx[i]! - x[i]!);
    const sy = tune.shape * (body.y + scale * ry[i]! - y[i]!);
    pullX -= sx;
    pullY -= sy;
    ax[i] =
      sx +
      tune.tension * (x[a]! + x[b]! - 2 * x[i]! - scale * lx[i]!) -
      tune.drag * vx[i]! +
      tune.viscosity * (vx[a]! + vx[b]! - 2 * vx[i]!);
    ay[i] =
      sy +
      tune.tension * (y[a]! + y[b]! - 2 * y[i]! - scale * ly[i]!) -
      tune.drag * vy[i]! +
      tune.viscosity * (vy[a]! + vy[b]! - 2 * vy[i]!);
  }
  for (let i = 0; i < n; i++) {
    if (i === hand.held) {
      x[i] = hand.x;
      y[i] = hand.y;
      vx[i] = hand.vx;
      vy[i] = hand.vy;
      continue;
    }
    vx[i]! += ax[i]! * DT;
    vy[i]! += ay[i]! * DT;
    x[i]! += vx[i]! * DT;
    y[i]! += vy[i]! * DT;
  }
  // the body feels a share of what the loop pulls it by, and its own spring home
  const bx =
    (BODY.share * pullX) / n -
    BODY.spring * (body.x - loop.home.x) -
    BODY.drag * body.vx;
  const by =
    (BODY.share * pullY) / n -
    BODY.spring * (body.y - loop.home.y) -
    BODY.drag * body.vy;
  body.vx += bx * DT;
  body.vy += by * DT;
  body.x += body.vx * DT;
  body.y += body.vy * DT;
}

/** Adds v (px/s) to every point along its outward normal */
export function pop(loop: Loop, v: number) {
  for (let i = 0; i < loop.n; i++) {
    loop.vx[i]! += loop.nx[i]! * v;
    loop.vy[i]! += loop.ny[i]! * v;
  }
}

/**
 * Plucks the loop where it reaches furthest along (dx, dy): a kick of v px/s
 * along that direction, falling off over about a sixth of the loop each way.
 */
export function pluck(loop: Loop, dx: number, dy: number, v: number) {
  const { n } = loop;
  let far = 0;
  let best = -Infinity;
  for (let i = 0; i < n; i++) {
    const d = loop.rx[i]! * dx + loop.ry[i]! * dy;
    if (d > best) {
      best = d;
      far = i;
    }
  }
  const width = n / 12;
  for (let i = 0; i < n; i++) {
    const k = Math.min(Math.abs(i - far), n - Math.abs(i - far));
    const fall = Math.exp(-((k / width) ** 2));
    loop.vx[i]! += dx * v * fall;
    loop.vy[i]! += dy * v * fall;
  }
}

/** The nearest point to (px, py) and its distance */
export function nearest(loop: Loop, px: number, py: number) {
  let at = 0;
  let best = Infinity;
  for (let i = 0; i < loop.n; i++) {
    const d = (loop.x[i]! - px) ** 2 + (loop.y[i]! - py) ** 2;
    if (d < best) {
      best = d;
      at = i;
    }
  }
  return { at, distance: Math.sqrt(best) };
}

/** Whether (px, py) is inside the loop as it is now, by the even-odd rule */
export function inside(loop: Loop, px: number, py: number) {
  const { n, x, y } = loop;
  let hit = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    if (
      y[i]! > py !== y[j]! > py &&
      px < ((x[j]! - x[i]!) * (py - y[i]!)) / (y[j]! - y[i]!) + x[i]!
    )
      hit = !hit;
  }
  return hit;
}

/** The loop's centroid and its length now */
export function measure(loop: Loop) {
  const { n, x, y } = loop;
  let cx = 0;
  let cy = 0;
  let length = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    cx += x[i]!;
    cy += y[i]!;
    length += Math.hypot(x[j]! - x[i]!, y[j]! - y[i]!);
  }
  return { cx: cx / n, cy: cy / n, length };
}

/** Whether the loop has come to rest on its pill at this scale */
export function settled(loop: Loop, scale: number) {
  const { n, rx, ry, x, y, vx, vy, body } = loop;
  if (Math.abs(body.vx) + Math.abs(body.vy) > 0.05) return false;
  if (Math.abs(body.x - loop.home.x) + Math.abs(body.y - loop.home.y) > 0.02)
    return false;
  for (let i = 0; i < n; i++) {
    if (Math.abs(vx[i]!) + Math.abs(vy[i]!) > 0.3) return false;
    if (
      Math.abs(x[i]! - body.x - scale * rx[i]!) +
        Math.abs(y[i]! - body.y - scale * ry[i]!) >
      0.03
    )
      return false;
  }
  return true;
}

/** Puts every point back on its pill, at rest */
export function rest(loop: Loop, scale: number) {
  const { n, rx, ry, x, y, vx, vy, body } = loop;
  body.x = loop.home.x;
  body.y = loop.home.y;
  body.vx = body.vy = 0;
  for (let i = 0; i < n; i++) {
    x[i] = body.x + scale * rx[i]!;
    y[i] = body.y + scale * ry[i]!;
    vx[i] = vy[i] = 0;
  }
}
