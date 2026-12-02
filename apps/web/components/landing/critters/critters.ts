import type { CritterEyes, CritterShape } from "./shapes";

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
};

/** Everyone on the floor, left to right: six critters, and mid-row the slash, ui/topia's own mascot. */
export const CRITTERS: Critter[] = [
  {
    shape: "pill",
    colors: ["#f2661c", "#ffc497"],
    eyes: "short",
    size: 0.92,
    label: "Dynamic Island",
    href: "/docs/motion/components/dynamic-island",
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
    shape: "stamp",
    colors: ["#e8483b", "#ffb4a8"],
    eyes: "short",
    size: 0.9,
    label: "Stamp Collection",
    href: "/docs/motion/components/stamp-collection",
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
  {
    shape: "card",
    colors: ["#eeb310", "#ffe07a"],
    eyes: "big",
    size: 1.08,
    label: "Photo Stack",
    href: "/docs/motion/components/photo-stack",
  },
  {
    shape: "toggle",
    colors: ["#24ad5c", "#b7f0c9"],
    eyes: "pills",
    size: 0.98,
    label: "Morphing Toolbar",
    href: "/docs/motion/components/morphing-toolbar",
  },
  {
    shape: "dot",
    colors: ["#8b73ee", "#e0d7ff"],
    eyes: "dashes",
    size: 0.74,
    label: "Sticker Peel",
    href: "/docs/motion/components/sticker-peel",
  },
];
