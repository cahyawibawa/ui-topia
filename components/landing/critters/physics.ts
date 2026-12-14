// Screen-space 2D bodies in stage pixels: x right, y up from the stage bottom.
// Plain math, no three.js, so it can be reasoned about (and tested) on its own.

/** r: round collision radius between bodies; wall: visual half-width, so wide shapes stop at the stage edge instead of poking past it */
export type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  r: number;
  wall: number;
  live: boolean;
  held: boolean;
  onFloor: boolean;
};
export type World = {
  w: number;
  h: number;
  floor: number;
  gravity: number;
  bounce: number;
};
export type Hand = { x: number; y: number };

/** Creature unit size in px for a stage width: one creature is ~1.36 units across. Phones get a relatively larger unit, since the name stacks there and the critters would otherwise read as specks; they may pile up a little. */
export function unitFor(w: number) {
  return Math.max(40, Math.min(132, w < 640 ? w / 7.4 : w / 10.5));
}

/** Floor line, px above the stage bottom */
export function floorFor(unit: number) {
  return 10 + unit * 0.16;
}

export function makeBody(r: number, wall = r): Body {
  return {
    x: 0,
    y: -9999,
    vx: 0,
    vy: 0,
    a: 0,
    va: 0,
    r,
    wall,
    live: false,
    held: false,
    onFloor: false,
  };
}

/** Where the i-th of n creatures enters: above the stage top, spread across, falling and tumbling */
export function dropStart(
  b: Body,
  i: number,
  n: number,
  world: World,
  rnd: () => number,
) {
  const lane = (i + 0.5 + (rnd() - 0.5) * 0.6) / n;
  b.live = true;
  b.held = false;
  b.onFloor = false;
  b.x = Math.min(world.w - b.wall, Math.max(b.wall, lane * world.w));
  b.y = world.h + b.r + 40 + rnd() * 160;
  b.vx = (rnd() - 0.5) * 140;
  b.vy = -60 - rnd() * 120;
  b.a = (rnd() - 0.5) * 1.2;
  b.va = (rnd() - 0.5) * 3;
}

/** Reduced motion: evenly spaced, resting on the floor, upright */
export function restInRow(bodies: Body[], world: World) {
  const gap = world.w / (bodies.length + 1);
  bodies.forEach((b, i) => {
    b.live = true;
    b.x = gap * (i + 1);
    b.y = world.floor + b.r;
    b.vx = b.vy = b.a = b.va = 0;
    b.onFloor = true;
  });
}

/** One substep. Returns landing strengths (0..1) by body index, for squash, fur shake and the thud. */
export function stepBodies(
  bodies: Body[],
  world: World,
  dt: number,
  hand: Hand | null,
): number[] {
  const impacts: number[] = [];
  const e = Math.max(0, Math.min(0.9, world.bounce));
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]!;
    impacts[i] = 0;
    if (!b.live) continue;
    if (b.held && hand) {
      // a stiff spring to the hand, kept inside the stage
      const tx = Math.min(world.w - b.wall, Math.max(b.wall, hand.x));
      const ty = Math.min(
        world.h - b.r * 0.6,
        Math.max(world.floor + b.r, hand.y),
      );
      b.vx = (tx - b.x) * 18;
      b.vy = (ty - b.y) * 18;
      b.va += (-b.vx * 0.00025 - b.va) * 4 * dt;
    } else b.vy -= world.gravity * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += b.va * dt;
    b.onFloor = false;
    if (b.y - b.r < world.floor) {
      b.y = world.floor + b.r;
      if (b.vy < -80) impacts[i] = Math.min(1, -b.vy / 1400);
      b.vy = -b.vy * e;
      if (Math.abs(b.vy) < 60) b.vy = 0;
      b.onFloor = true;
      b.vx *= 1 - 3 * dt;
      // rolling: spin follows the ground speed
      b.va += (-b.vx / b.r - b.va) * Math.min(1, 3 * dt);
    }
    if (b.x - b.wall < 0) {
      b.x = b.wall;
      b.vx = Math.abs(b.vx) * e;
    }
    if (b.x + b.wall > world.w) {
      b.x = world.w - b.wall;
      b.vx = -Math.abs(b.vx) * e;
    }
    b.va *= 1 - 0.6 * dt;
    if (b.onFloor) {
      // sit back up: a spring toward upright on the shortest way round
      const tilt = Math.atan2(Math.sin(b.a), Math.cos(b.a));
      b.va += -tilt * 38 * dt;
      b.va *= 1 - 4 * dt;
    }
  }
  // soft discs: overlap pushed apart half each, closing speed reflected
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const p = bodies[i]!;
      const q = bodies[j]!;
      if (!p.live || !q.live) continue;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy);
      const min = (p.r + q.r) * 0.92;
      if (d >= min) continue;
      const nx = d > 0 ? dx / d : 1;
      const ny = d > 0 ? dy / d : 0;
      const half = (min - d) / 2;
      p.x -= nx * half;
      p.y -= ny * half;
      q.x += nx * half;
      q.y += ny * half;
      const closing = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
      if (closing < 0) {
        const jn = (-(1 + e) * closing) / 2;
        p.vx -= jn * nx;
        p.vy -= jn * ny;
        q.vx += jn * nx;
        q.vy += jn * ny;
        const slide = (q.vx - p.vx) * -ny + (q.vy - p.vy) * nx;
        p.va += slide * 0.002;
        q.va -= slide * 0.002;
      }
    }
  }
  // a crowded row can shove a body back past a wall or into the floor: those have the last word
  for (const b of bodies) {
    if (!b.live) continue;
    if (b.x - b.wall < 0) b.x = b.wall;
    if (b.x + b.wall > world.w) b.x = world.w - b.wall;
    if (b.y - b.r < world.floor) {
      b.y = world.floor + b.r;
      if (b.vy < 0) b.vy = 0;
    }
    // a held body can't be shoved up out of the stage by the crowd it's dragged into
    if (b.held && hand && b.y > world.h - b.r * 0.6) b.y = world.h - b.r * 0.6;
  }
  return impacts;
}

/** Topmost live body under a point (later bodies draw on top) */
export function bodyAt(bodies: Body[], x: number, y: number) {
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i]!;
    if (b.live && Math.hypot(b.x - x, b.y - y) < b.r * 0.95) return i;
  }
  return -1;
}
