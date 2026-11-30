/**
 * Adapted from the shelf-drop lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

/**
 * What is standing on the ledge.
 *
 * Six prints in one size family, so the picture is the only thing telling one
 * from another. A print is either a `src` or the original sky-over-ground
 * picture built from four colours, which is enough to read as a landscape at
 * 72px and costs no image request. The heights differ because a row of identical
 * rectangles reads as a chart rather than as things somebody put on a shelf.
 */
export type Print = {
  id: string;
  title: string;
  /** the card's size in stage pixels */
  width: number;
  height: number;
  /** how far it leans at rest, in degrees */
  lean: number;
  /** a picture for the card, shown to fill it. A 3:4 portrait works best. */
  src?: string;
  /** without a `src`, a sky, a ground, and where the light in it sits */
  sky?: string;
  ground?: string;
  light?: string;
  lightAt?: string;
};

/**
 * The default row, read from a folder. The component uses the hosted copy, and
 * the docs pass their own `/images/shelf-drop` so the page works before a deploy.
 *
 * Six public-domain works from the Metropolitan Museum of Art's Open Access
 * collection (CC0), cropped to 3:4 and lightly graded:
 *   Shower    Utagawa Hiroshige, "Sudden Shower over Shin-Ōhashi Bridge and Atake", 1857, Met 55433
 *   Carp      Yashima Gakutei, "Carp and Pine", Met 54425
 *   Crane     Yashima Gakutei, "White Crane Flying across the Sun's Disc", 1835?, Met 54324
 *   Cypress   Vincent van Gogh, "Cypresses", 1889, Met 437980
 *   Moon      John Adams Whipple, "The Moon", 1857-60, Met 262301
 *   Snow      Utagawa Hiroshige, "Evening Snow at Kanbara", ca. 1833-34, Met 56915
 */
export const printsAt = (base: string): Print[] => [
  {
    id: "shower",
    title: "Shower",
    width: 72,
    height: 96,
    lean: 0,
    src: `${base}/shower.webp`,
  },
  {
    id: "carp",
    title: "Carp",
    width: 66,
    height: 88,
    lean: -1.5,
    src: `${base}/carp.webp`,
  },
  {
    id: "crane",
    title: "Crane",
    width: 74,
    height: 102,
    lean: 0,
    src: `${base}/crane.webp`,
  },
  {
    id: "cypress",
    title: "Cypress",
    width: 64,
    height: 86,
    lean: 1,
    src: `${base}/cypress.webp`,
  },
  {
    id: "moon",
    title: "Moon",
    width: 70,
    height: 94,
    lean: 0,
    src: `${base}/moon.webp`,
  },
  {
    id: "snow",
    title: "Snow",
    width: 68,
    height: 90,
    lean: -1,
    src: `${base}/snow.webp`,
  },
];

const HOSTED = "https://uitopia.vercel.app/images/shelf-drop";

export const PRINTS: Print[] = printsAt(HOSTED);

/** the default gap between prints, in stage pixels */
export const GAP = 18;

/**
 * Where each print's left edge falls, and how wide the whole row is. Walked
 * across the row once per `prints` array rather than once per render.
 */
export function layoutRow(prints: readonly Print[], gap: number = GAP) {
  const left: number[] = [];
  let cursor = 0;
  for (const print of prints) {
    left.push(cursor);
    cursor += print.width + gap;
  }
  return { left, width: Math.max(0, cursor - gap) };
}
