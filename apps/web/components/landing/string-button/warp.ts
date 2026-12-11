/**
 * Adapted from the string-button lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

/**
 * The label, stuck to the button. The text is a small grid laid over the
 * resting pill, and every grid point is tied to the loop by its mean value
 * coordinates: one weight per loop point, worked out once from the rest
 * shape. A grid point's place in any frame is the weighted sum of where the
 * loop's points are now. The weights reproduce any affine map exactly, so at
 * rest, under a press and while the body swings the text is only moved and
 * scaled, and a pulled edge drags the text near it along, stretched and
 * folded the same way the face is.
 *
 * The text is drawn once into a canvas, and each frame each grid cell is
 * drawn from it as two triangles with their own affine transform.
 */

import type { Loop } from "./rope";

/** cells across and down the label */
export const COLS = 14;
export const ROWS = 3;

export interface Warp {
  /** the text, drawn once, and how many of its pixels make one CSS pixel */
  image: HTMLCanvasElement;
  density: number;
  /** each grid point's normalized weights, one row of n per point */
  weights: Float64Array;
  /** grid points' places this frame */
  gx: Float64Array;
  gy: Float64Array;
}

/**
 * The mean value coordinates of (vx, vy) inside the loop at rest, normalized.
 * w_i = (tan(a_(i-1) / 2) + tan(a_i / 2)) / |p_i - v|, where a_i is the angle
 * at v between loop points i and i + 1.
 */
function coordinates(loop: Loop, vx: number, vy: number, out: Float64Array) {
  const { n, rx, ry } = loop;
  const hx = loop.home.x;
  const hy = loop.home.y;
  const dist = new Float64Array(n);
  const half = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const ax = hx + rx[i]! - vx;
    const ay = hy + ry[i]! - vy;
    dist[i] = Math.hypot(ax, ay);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = hx + rx[i]! - vx;
    const ay = hy + ry[i]! - vy;
    const bx = hx + rx[j]! - vx;
    const by = hy + ry[j]! - vy;
    const angle = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    half[i] = Math.tan(angle / 2);
  }
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const w = (half[(i + n - 1) % n]! + half[i]!) / dist[i]!;
    out[i] = w;
    sum += w;
  }
  for (let i = 0; i < n; i++) out[i]! /= sum;
}

/**
 * Draws the text into a canvas sized to its own ink plus a margin, centred on
 * the loop's home, and ties a grid over it to the loop at rest.
 */
export function makeWarp(
  loop: Loop,
  text: string,
  font: string,
  color: string,
  density: number,
): Warp {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) throw new Error("no 2d context");
  probe.font = font;
  const m = probe.measureText(text);
  const ascent = m.actualBoundingBoxAscent;
  const descent = m.actualBoundingBoxDescent;
  const pad = 3;
  const w = Math.ceil(m.width + 2 * pad);
  const h = Math.ceil(ascent + descent + 2 * pad);

  const image = document.createElement("canvas");
  image.width = Math.ceil(w * density);
  image.height = Math.ceil(h * density);
  const ctx = image.getContext("2d");
  if (!ctx) throw new Error("no 2d context");
  ctx.scale(density, density);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, pad, pad + ascent);

  const points = (COLS + 1) * (ROWS + 1);
  const weights = new Float64Array(points * loop.n);
  const row = new Float64Array(loop.n);
  const left = loop.home.x - w / 2;
  const top = loop.home.y - h / 2;
  for (let r = 0; r <= ROWS; r++) {
    for (let c = 0; c <= COLS; c++) {
      coordinates(loop, left + (c / COLS) * w, top + (r / ROWS) * h, row);
      weights.set(row, (r * (COLS + 1) + c) * loop.n);
    }
  }
  return {
    image,
    density,
    weights,
    gx: new Float64Array(points),
    gy: new Float64Array(points),
  };
}

/** Moves every grid point to where the loop has taken it this frame */
function place(warp: Warp, loop: Loop) {
  const { n, x, y } = loop;
  const { weights, gx, gy } = warp;
  for (let g = 0; g < gx.length; g++) {
    let px = 0;
    let py = 0;
    const o = g * n;
    for (let i = 0; i < n; i++) {
      px += weights[o + i]! * x[i]!;
      py += weights[o + i]! * y[i]!;
    }
    gx[g] = px;
    gy[g] = py;
  }
}

/** how far each triangle is grown past its edges, so neighbours overlap and no seam shows (px) */
const BLEED = 0.35;
/** how far the grid may sit off one affine map and still be drawn as one image (px) */
const FLAT = 0.15;

/** a triangle's three corners as x, y pairs */
type Six = [number, number, number, number, number, number];

/**
 * Draws one triangle of the image, from source points s (image pixels) to
 * destination points d (CSS pixels), clipped to the destination.
 */
function triangle(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  dpr: number,
  s: Six,
  d: Six,
) {
  // grow the destination about its centroid by BLEED
  const cx = (d[0] + d[2] + d[4]) / 3;
  const cy = (d[1] + d[3] + d[5]) / 3;
  for (let k = 0; k < 6; k += 2) {
    const ex = d[k]! - cx;
    const ey = d[k + 1]! - cy;
    const len = Math.hypot(ex, ey) || 1;
    d[k]! += (ex / len) * BLEED;
    d[k + 1]! += (ey / len) * BLEED;
  }
  const [s0x, s0y, s1x, s1y, s2x, s2y] = s;
  const [d0x, d0y, d1x, d1y, d2x, d2y] = d;
  const det = (s1x - s0x) * (s2y - s0y) - (s2x - s0x) * (s1y - s0y);
  if (Math.abs(det) < 1e-9) return;
  // the affine map taking the source triangle onto the destination one
  const a = ((d1x - d0x) * (s2y - s0y) - (d2x - d0x) * (s1y - s0y)) / det;
  const b = ((d1y - d0y) * (s2y - s0y) - (d2y - d0y) * (s1y - s0y)) / det;
  const c = ((d2x - d0x) * (s1x - s0x) - (d1x - d0x) * (s2x - s0x)) / det;
  const e = ((d2y - d0y) * (s1x - s0x) - (d1y - d0y) * (s2x - s0x)) / det;
  const fx = d0x - a * s0x - c * s0y;
  const fy = d0y - b * s0x - e * s0y;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.beginPath();
  ctx.moveTo(d0x, d0y);
  ctx.lineTo(d1x, d1y);
  ctx.lineTo(d2x, d2y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, e, fx, fy);
  ctx.drawImage(image, 0, 0);
  ctx.restore();
}

/** Draws the label where the loop has carried it */
export function drawWarp(
  ctx: CanvasRenderingContext2D,
  warp: Warp,
  loop: Loop,
  dpr: number,
) {
  place(warp, loop);
  const { image, gx, gy } = warp;
  const sw = image.width / COLS;
  const sh = image.height / ROWS;
  const at = (r: number, c: number) => r * (COLS + 1) + c;

  // At rest, under a press and while the body swings, the grid is one affine
  // map of the image, and drawing it whole keeps the letters as sharp as plain
  // text. The triangles overlap at their edges, which thickens the glyphs a
  // little, so they are only used once the text is really bent.
  const o = at(0, 0);
  const ux = (gx[at(0, COLS)]! - gx[o]!) / COLS;
  const uy = (gy[at(0, COLS)]! - gy[o]!) / COLS;
  const vx = (gx[at(ROWS, 0)]! - gx[o]!) / ROWS;
  const vy = (gy[at(ROWS, 0)]! - gy[o]!) / ROWS;
  let flat = true;
  for (let r = 0; r <= ROWS && flat; r++) {
    for (let c = 0; c <= COLS; c++) {
      const g = at(r, c);
      const ex = gx[o]! + c * ux + r * vx - gx[g]!;
      const ey = gy[o]! + c * uy + r * vy - gy[g]!;
      if (Math.abs(ex) + Math.abs(ey) > FLAT) {
        flat = false;
        break;
      }
    }
  }
  if (flat) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.transform(ux / sw, uy / sw, vx / sh, vy / sh, gx[o]!, gy[o]!);
    ctx.drawImage(image, 0, 0);
    ctx.restore();
    return;
  }

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p00 = at(r, c);
      const p01 = at(r, c + 1);
      const p10 = at(r + 1, c);
      const p11 = at(r + 1, c + 1);
      const sx = c * sw;
      const sy = r * sh;
      triangle(
        ctx,
        image,
        dpr,
        [sx, sy, sx + sw, sy, sx, sy + sh],
        [gx[p00]!, gy[p00]!, gx[p01]!, gy[p01]!, gx[p10]!, gy[p10]!],
      );
      triangle(
        ctx,
        image,
        dpr,
        [sx + sw, sy, sx + sw, sy + sh, sx, sy + sh],
        [gx[p01]!, gy[p01]!, gx[p11]!, gy[p11]!, gx[p10]!, gy[p10]!],
      );
    }
  }
}
