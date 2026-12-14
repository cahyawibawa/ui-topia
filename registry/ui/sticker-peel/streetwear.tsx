import { DISC, SQUIRCLE, type StickerDef, scalloped, star } from "./motifs";

/*
 * Eight streetwear stickers, every one of them original.
 *
 * They are drawn from genres rather than from labels: the box-logo sticker, the
 * outdoor-tech shield, the camp patch, the loud type block, the nautical crest,
 * the skate starburst, the workwear label and the run-club capsule. The names on
 * them are invented. Nothing here copies a mark, a lettering style or a colour
 * pairing that belongs to a real brand, which is also why none of these should be
 * swapped for one: a logo is somebody's trademark and does not ship in a
 * registry. Pass your own `stickers` for artwork you have the rights to.
 *
 * Lettering is live text, not outlines, so it follows whatever heavy sans the
 * system has. `textLength` pins each word to the width it was drawn for, which is
 * what keeps a fallback face from overflowing the die cut.
 */

const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

function Word({
  children,
  y,
  size,
  length,
  fill,
  weight = 900,
  x = 0,
}: {
  children: string;
  y: number;
  size: number;
  length: number;
  fill: string;
  weight?: number;
  x?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={fill}
      fontFamily={FONT}
      fontSize={size}
      fontWeight={weight}
      lengthAdjust="spacingAndGlyphs"
      textAnchor="middle"
      textLength={length}
    >
      {children}
    </text>
  );
}

/** a wide label with a hair of radius, which is what a woven tag is cut to */
const LABEL =
  "M -41 -24 H 41 A 3 3 0 0 1 44 -21 V 21 A 3 3 0 0 1 41 24 H -41 A 3 3 0 0 1 -44 21 V -21 A 3 3 0 0 1 -41 -24 Z";

/** a tall shield, flat on top and coming to a point */
const SHIELD = "M -33 -43 H 33 V 6 C 33 26 15 37 0 45 C -15 37 -33 26 -33 6 Z";

/** a squarer label, for the stitched one */
const PATCH =
  "M -36 -32 H 36 A 4 4 0 0 1 40 -28 V 28 A 4 4 0 0 1 36 32 H -36 A 4 4 0 0 1 -40 28 V -28 A 4 4 0 0 1 -36 -32 Z";

/** a capsule, as wide as the box allows */
const CAPSULE =
  "M -27 -20 H 27 A 20 20 0 0 1 27 20 H -27 A 20 20 0 0 1 -27 -20 Z";

const SEAL = scalloped(16, 38, 3.5);
const BURST = star(16, 46, 37);

export const STREETWEAR: StickerDef[] = [
  {
    id: "overprint",
    label: "Overprint box-logo sticker",
    cut: LABEL,
    ink: { face: "#c6f432", glow: "#e6ff85", edge: "#8cb30e", mark: "#0d0d0d" },
    at: { x: 0.16, y: 0.27 },
    size: 0.38,
    angle: -8,
    art: (
      <>
        <rect x="-34" y="-17.5" width="68" height="1.8" fill="#0d0d0d" />
        <Word fill="#0d0d0d" length={62} size={14.5} y={5.2}>
          OVERPRINT
        </Word>
        <rect x="-34" y="15.7" width="68" height="1.8" fill="#0d0d0d" />
      </>
    ),
  },
  {
    id: "ridge",
    label: "Ridge Works shield sticker",
    cut: SHIELD,
    ink: { face: "#2d3a35", glow: "#5a6e66", edge: "#18211d", mark: "#ff7a2f" },
    at: { x: 0.38, y: 0.34 },
    size: 0.3,
    angle: 6,
    art: (
      <>
        <path d="M -21 15 L -8 -9 L 0 5 L 10 -17 L 23 15 Z" fill="#ff7a2f" />
        <path
          d="M -8 -9 L -2.5 0.5 L -8 3 L -11.5 -3 Z"
          fill="#2d3a35"
          opacity=".28"
        />
        <circle cx="-14" cy="-20" r="4.2" fill="#f4ede0" />
        <Word fill="#f4ede0" length={36} size={6.2} y={27.5}>
          RIDGE WORKS
        </Word>
      </>
    ),
  },
  {
    id: "summit",
    label: "Summit Club patch sticker",
    cut: DISC,
    ink: { face: "#e8d5a8", glow: "#fff0c8", edge: "#b19552", mark: "#3b2a16" },
    at: { x: 0.62, y: 0.25 },
    size: 0.3,
    angle: -6,
    art: (
      <>
        <Word fill="#3b2a16" length={34} size={8} y={-21}>
          SUMMIT
        </Word>
        <path
          d="M -15 12 L 0 -13 L 15 12 Z"
          fill="none"
          stroke="#3b2a16"
          strokeLinejoin="round"
          strokeWidth="3.2"
        />
        <path d="M 0 -13 L -4.5 12 H 4.5 Z" fill="#3b2a16" />
        <path
          d="M -25 12 H 25"
          stroke="#3b2a16"
          strokeLinecap="round"
          strokeWidth="3.2"
        />
        <circle cx="-21" cy="-6" r="1.8" fill="#3b2a16" />
        <circle cx="21" cy="-9" r="1.8" fill="#3b2a16" />
        <Word fill="#3b2a16" length={22} size={7.5} y={27}>
          CLUB
        </Word>
      </>
    ),
  },
  {
    id: "hour",
    label: "Good Hour sticker",
    cut: SQUIRCLE,
    ink: { face: "#ff4fa3", glow: "#ff9bcc", edge: "#bf2271", mark: "#1a0a12" },
    at: { x: 0.85, y: 0.33 },
    size: 0.3,
    angle: 10,
    art: (
      <>
        <Word fill="#1a0a12" length={34} size={6} weight={700} y={-21}>
          SAT · SUN
        </Word>
        <Word fill="#1a0a12" length={54} size={21} y={-1}>
          GOOD
        </Word>
        <Word fill="#1a0a12" length={54} size={21} y={21}>
          HOUR
        </Word>
      </>
    ),
  },
  {
    id: "ironwood",
    label: "Ironwood Supply label sticker",
    cut: PATCH,
    ink: { face: "#b5894f", glow: "#ddb67f", edge: "#78552a", mark: "#1d2433" },
    at: { x: 0.15, y: 0.72 },
    size: 0.34,
    angle: 7,
    art: (
      <>
        <rect
          x="-30"
          y="-22"
          width="60"
          height="44"
          rx="2"
          fill="none"
          stroke="#1d2433"
          strokeDasharray="3 2.4"
          strokeWidth="1.6"
        />
        <Word fill="#1d2433" length={30} size={5.5} weight={700} y={-10}>
          No. 07
        </Word>
        <Word fill="#1d2433" length={50} size={11.5} y={3}>
          IRONWOOD
        </Word>
        <Word fill="#1d2433" length={36} size={6} weight={700} y={14}>
          SUPPLY CO.
        </Word>
      </>
    ),
  },
  {
    id: "oar",
    label: "Salt & Oar crest sticker",
    cut: SEAL,
    ink: { face: "#17305e", glow: "#4f78c4", edge: "#0b1a38", mark: "#f3ead2" },
    at: { x: 0.38, y: 0.75 },
    size: 0.3,
    angle: -9,
    art: (
      <>
        <Word fill="#f3ead2" length={42} size={6.4} y={-22}>
          SALT &amp; OAR
        </Word>
        <path d="M 0 -17 L 13 5 H 0 Z" fill="#f3ead2" />
        <path d="M -2.5 -13 L -14 5 H -2.5 Z" fill="#f3ead2" opacity=".78" />
        <path d="M -17 9 H 17 L 11 16 H -11 Z" fill="#f3ead2" />
        <path
          d="M -22 24 q 5.5 -5 11 0 t 11 0 t 11 0 t 11 0"
          fill="none"
          stroke="#f3ead2"
          strokeLinecap="round"
          strokeWidth="2.2"
        />
      </>
    ),
  },
  {
    id: "league",
    label: "Street League starburst sticker",
    cut: BURST,
    ink: { face: "#ffd60a", glow: "#ffeb7a", edge: "#bf9a00", mark: "#111111" },
    at: { x: 0.63, y: 0.69 },
    size: 0.36,
    angle: 4,
    art: (
      <>
        <Word fill="#111111" length={52} size={14} y={-3}>
          STREET
        </Word>
        <Word fill="#111111" length={52} size={14} y={13}>
          LEAGUE
        </Word>
        <rect x="-26" y="17.5" width="52" height="2.2" fill="#111111" />
      </>
    ),
  },
  {
    id: "longrun",
    label: "Long Run Club capsule sticker",
    cut: CAPSULE,
    ink: { face: "#121212", glow: "#3d3d3d", edge: "#000000", mark: "#f6f6f2" },
    at: { x: 0.86, y: 0.76 },
    size: 0.36,
    angle: -5,
    art: (
      <>
        <circle cx="-30" cy="0" r="5.2" fill="#ff5a1f" />
        <Word fill="#f6f6f2" length={52} size={9} weight={800} x={7} y={3.2}>
          LONG RUN CLUB
        </Word>
      </>
    ),
  },
];
