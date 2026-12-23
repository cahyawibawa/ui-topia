/**
 * Adapted from the photo-stack lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

/**
 * Where every photo sits, in stage pixels, as a function of the stage's size
 * and the one question that matters: is the pile shut or is a photo open.
 *
 * Pure and DOM-free. The component measures the stage once per resize and asks
 * this for targets.
 */

/** the centre of a card as an offset from the stage's centre, and its box */
export interface Pose {
  cx: number;
  cy: number;
  rotate: number;
  width: number;
  height: number;
  opacity: number;
}

export interface Size {
  /** the open photo */
  bigW: number;
  bigH: number;
  /** a photo in the pile */
  cardW: number;
  cardH: number;
  /** the space between two photos in the carousel */
  gap: number;
}

/** room kept above and below the open photo for the controls and the caption */
const CHROME = 112;

/** how much of a neighbour shows past the open photo at the stage's edge */
const PEEK = 40;

/** the tallest an open photo gets, however big the stage is */
export const MAX_OPEN = 360;

/**
 * The open photo is as tall as the stage allows once the close control above
 * it and the caption under it have their rows, and never so wide that a
 * neighbour has no room to peek. The pile is 0.6 of it, so opening a photo is a
 * visible step up in size rather than a nudge. `aspect` is width over height.
 */
export function sizes(stageW: number, stageH: number, aspect: number): Size {
  const gap = Math.max(16, stageW * 0.04);
  const bigH = Math.max(
    0,
    Math.min(stageH - CHROME, (stageW - 2 * (gap + PEEK)) / aspect, MAX_OPEN),
  );
  const cardH = bigH * 0.6;
  return {
    bigW: bigH * aspect,
    bigH,
    cardW: cardH * aspect,
    cardH,
    gap,
  };
}

/*
 * The pile, front first. Each card behind the front one leans a different way
 * and shifts off centre, so a sliver of it leaks out on the left or the right,
 * and that sliver is a target: pressing it opens that photo. Shifts are shares
 * of the card so the pile is the same shape at every size.
 */
const TILT = [-2, 6, -7, 3, -4] as const;
const SHIFT_X = [0, 0.12, -0.12, 0.05, -0.05] as const;
const SHIFT_Y = [0, -0.035, -0.05, -0.065, -0.075] as const;

/**
 * How much further the cards behind lean out while a pointer is over the pile.
 * It is the only thing at rest that says the front card can be moved.
 */
export const SPREAD = 1.45;

/**
 * Every number that sets how the pile moves and how a drag is read, with the
 * value it has when none is passed. The springs are in stiffness and damping,
 * the durations in milliseconds, the shares in fractions of a photo's width.
 */
export interface PhotoStackTuning {
  /** the pile answering the hand: quick, barely overshooting */
  settleStiffness: number;
  settleDamping: number;
  /** opening and closing, which carry a card across the stage, so softer */
  travelStiffness: number;
  travelDamping: number;
  /** how long a thrown card takes to clear the pile */
  throwMs: number;
  /** how far the cards behind lean out under a pointer, 1 being not at all */
  fan: number;
  /** rotation per pixel of drag */
  twist: number;
  /** how far a drag has to go, as a share of the card, to throw it */
  throwShare: number;
  /** how far a swipe has to go, as a share of the open photo, to turn a page */
  pageShare: number;
  /** a flick faster than this, in pixels a second, counts however short */
  flick: number;
}

export const TUNING_DEFAULTS: PhotoStackTuning = {
  settleStiffness: 480,
  settleDamping: 40,
  travelStiffness: 340,
  travelDamping: 34,
  throwMs: 200,
  fan: SPREAD,
  twist: 0.05,
  throwShare: 0.3,
  pageShare: 0.2,
  flick: 500,
};

export function stackPose(
  depth: number,
  size: Size,
  spread: boolean,
  lean = SPREAD,
): Pose {
  const d = Math.max(0, depth);
  /* past the presets the leans and shifts cycle through the cards behind the
     front one, while each step further back still climbs a little higher, so
     no two cards sit in the same place */
  const last = TILT.length - 1;
  const p = d <= last ? d : 1 + ((d - 1) % last);
  const fan = spread && d > 0 ? lean : 1;
  const climb = d <= last ? 0 : (d - last) * 0.012;
  return {
    cx: (SHIFT_X[p] ?? 0) * size.cardW * fan,
    cy: ((SHIFT_Y[p] ?? 0) - climb) * size.cardH + size.cardH * 0.04,
    rotate: (TILT[p] ?? 0) * fan,
    width: size.cardW,
    height: size.cardH,
    opacity: 1,
  };
}

/** the open photo sits a little above centre, so the caption has its row */
const LIFT = 10;

/**
 * A photo `offset` places from the one open, `drag` pixels into a swipe.
 * Two away and further are out of the stage and transparent, so a pile of
 * any length is a carousel of three.
 */
export function carouselPose(offset: number, size: Size, drag: number): Pose {
  const far = Math.abs(offset);
  return {
    cx: offset * (size.bigW + size.gap) + drag,
    cy: -LIFT,
    rotate: 0,
    width: size.bigW,
    height: size.bigH,
    opacity: far === 0 ? 1 : far === 1 ? 0.55 : 0,
  };
}

/** where the caption row starts, below the open photo */
export function captionTop(stageH: number, size: Size): number {
  return stageH / 2 - LIFT + size.bigH / 2 + 12;
}

/**
 * Past either end of the carousel a swipe gives a third of what it asked for,
 * which says there is nothing further without a hard stop.
 */
export function resist(drag: number, open: number, count: number): number {
  const atStart = open === 0 && drag > 0;
  const atEnd = open === count - 1 && drag < 0;
  return atStart || atEnd ? drag / 3 : drag;
}
