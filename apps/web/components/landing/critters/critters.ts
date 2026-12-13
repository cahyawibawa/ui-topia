import type { CritterEyes, CritterShape, YarnLook } from "./shapes";

export type Critter = {
  shape: CritterShape;
  /** [root, tip] fur colours */
  colors: [string, string];
  eyes: CritterEyes;
  /** Relative size, 0.5–1.8 */
  size: number;
  /** What it stands for, named in the caption when touched */
  label: string;
  href: string;
  /** The main character: a fuller face that watches, cheers and startles at what you do to the others */
  hero?: boolean;
  /** Crocheted rather than furry: stitch rows instead of strands. `colors` are [body, crest] */
  yarn?: YarnLook;
};

/**
 * Everyone on the floor, left to right: seven crocheted balaclavas, two fuzzy interface parts, and
 * mid-row the slash, ui/topia's own mascot.
 */
export const CRITTERS: Critter[] = [
  // black, buffalo horns, pink-trimmed eyes and mouth
  {
    shape: "balaclava",
    colors: ["#0c0c0e", "#ff3d8b"],
    eyes: "beads",
    size: 1.1,
    label: "Forecast List",
    href: "/docs/motion/components/forecast-list",
    yarn: {
      ears: "none",
      horns: true,
      trim: "#ff3d8b",
      mouth: true,
      skin: "#3a0f26",
      eye: "#ffffff",
    },
  },
  {
    shape: "pill",
    colors: ["#f2661c", "#ffc497"],
    eyes: "short",
    size: 0.92,
    label: "Dynamic Island",
    href: "/docs/motion/components/dynamic-island",
  },
  // red, black mohawk, long floppy cream ears
  {
    shape: "balaclava",
    colors: ["#e3242b", "#141416"],
    eyes: "beads",
    size: 1.05,
    label: "Photo Stack",
    href: "/docs/motion/components/photo-stack",
    yarn: {
      ears: "floppy",
      mohawk: true,
      trim: "#141416",
      earL: "#f3e7d3",
      earR: "#f3e7d3",
      skin: "#8f1117",
      eye: "#ffffff",
    },
  },
  {
    shape: "cursor",
    colors: ["#e0478f", "#ffbfdc"],
    eyes: "short",
    size: 0.98,
    label: "Smooth Caret",
    href: "/docs/motion/components/smooth-caret",
  },
  {
    shape: "slash",
    colors: ["#2556f5", "#abc0ff"],
    eyes: "big",
    size: 1.6,
    label: "ui/topia",
    href: "/docs/motion",
    hero: true,
  },
  // black, white, green and red panels, bunny ears, white pods
  {
    shape: "balaclava",
    colors: ["#0f0f10", "#d62229"],
    eyes: "beads",
    size: 1.05,
    label: "Tear Calendar",
    href: "/docs/motion/components/tear-calendar",
    yarn: {
      ears: "tall",
      flag: true,
      pods: true,
      earL: "#0f0f10",
      earR: "#1c9a45",
      eye: "#1c9a45",
    },
  },
  // lime head, hot-pink rim round the eye slit, pink horns
  {
    shape: "balaclava",
    colors: ["#8fd02b", "#e8336d"],
    eyes: "beads",
    size: 1.05,
    label: "Card Stack",
    href: "/docs/motion/components/card-stack",
    yarn: {
      ears: "tall",
      trim: "#e8336d",
      earL: "#e8336d",
      earR: "#e8336d",
      eye: "#e8336d",
    },
  },
  // armoured in keycaps
  {
    shape: "balaclava",
    colors: ["#111113", "#111113"],
    eyes: "beads",
    size: 1.1,
    label: "Specimen Stack",
    href: "/docs/motion/components/specimen-stack",
    yarn: { ears: "none", keys: true, skin: "#1b1b1f", eye: "#ffffff" },
  },
  // black, a fan of red spikes, flames across the face, red-ringed eyes and a zipped mouth
  {
    shape: "balaclava",
    colors: ["#0d0d0f", "#d6141c"],
    eyes: "beads",
    size: 1.1,
    label: "Sticker Peel",
    href: "/docs/motion/components/sticker-peel",
    yarn: {
      ears: "none",
      fan: 9,
      flame: true,
      trim: "#d6141c",
      mouth: true,
      zip: true,
      skin: "#6a0a10",
      eye: "#ffffff",
    },
  },
  // navy with red mohawk
  {
    shape: "balaclava",
    colors: ["#1c2b4d", "#e5252f"],
    eyes: "beads",
    size: 1.05,
    label: "Shelf Drop",
    href: "/docs/motion/components/shelf-drop",
    yarn: { ears: "round", mohawk: true, eye: "#e5252f" },
  },
];

/** Looks that are built but off the floor, kept so they can come back: add one to `CRITTERS` to bring it in. */
export const ARCHIVED: Critter[] = [
  // Full Duri: black, purple spikes all over, a purple rim round the eyes
  {
    shape: "balaclava",
    colors: ["#0c0c0e", "#7a3fd0"],
    eyes: "beads",
    size: 1.1,
    label: "Stamp Collection",
    href: "/docs/motion/components/stamp-collection",
    yarn: {
      ears: "none",
      spikes: 22,
      trim: "#7a3fd0",
      skin: "#1d1030",
      eye: "#ffffff",
    },
  },
];
