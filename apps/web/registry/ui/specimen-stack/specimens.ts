/**
 * Adapted from the specimen-stack lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

/*
 * The specimens, as data. A formula is a list of parts, where a string
 * is set on the line and a one-item tuple is a subscript, so the markup is real
 * `<sub>` elements and the screen-reader text is the same list joined.
 */

export type Formula = readonly (string | readonly [string])[];

export interface Specimen {
  /** a stable key, so a new set of specimens starts a new fan */
  id: string;
  name: string;
  /** an image URL, shown full-bleed on the front */
  src: string;
  /** a close-up texture for the strip on the back. Defaults to a crop of `src` */
  texture?: string;
  /** the line under the name: a list of parts, where a one-item tuple is a subscript */
  formula: Formula;
  /** the low and high ends of its menace, out of ten */
  menace: readonly [number, number];
  /** where it was made */
  origin: string;
  /** what it is made of */
  material: string;
  /** how heavy it is, with its unit */
  weight: string;
  /** who carries it */
  bearer: string;
  /** the relic's own colour, for the swatch on the back of its card */
  hue: string;
  note: string;
}

/** where the default art is hosted */
const HOSTED = "https://uitopia.vercel.app/images/specimen-stack";

/**
 * The default five, read from a folder. The component uses the hosted copy,
 * and the docs pass their own `/images/specimen-stack` so the page works
 * before a deploy.
 */
export const specimensAt = (base: string = HOSTED): readonly Specimen[] => [
  {
    id: "berserker-helm",
    name: "Berserker Helm",
    src: `${base}/berserker-helm.webp`,
    texture: `${base}/berserker-helm-texture.webp`,
    formula: ["Armor of the Berserker"],
    menace: [8, 9],
    origin: "Hill of Swords",
    material: "Cursed iron",
    weight: "11 kg",
    bearer: "Guts",
    hue: "#c2261b",
    note: "A wolf-faced helm that feeds on its wearer. It dulls pain and fear, and leaves only the rage.",
  },
  {
    id: "dragon-slayer",
    name: "Dragon Slayer",
    src: `${base}/dragon-slayer.webp`,
    texture: `${base}/dragon-slayer-texture.webp`,
    formula: ["Too big to be called a sword"],
    menace: [9, 10],
    origin: "Godot's forge",
    material: "Raw iron",
    weight: "200 kg",
    bearer: "Guts",
    hue: "#6f6a66",
    note: "A slab of iron more than a sword. It is not for cutting, but for crushing what it hits.",
  },
  {
    id: "crimson-behelit",
    name: "Crimson Behelit",
    src: `${base}/crimson-behelit.webp`,
    texture: `${base}/crimson-behelit-texture.webp`,
    formula: ["Egg of the King"],
    menace: [10, 10],
    origin: "Unknown",
    material: "Blood stone",
    weight: "0.3 kg",
    bearer: "Griffith",
    hue: "#a3121a",
    note: "Its face is never quite in line. Bled upon at the hour of eclipse, it opens a door to the Godhand.",
  },
  {
    id: "falcon-mask",
    name: "Falcon Mask",
    src: `${base}/falcon-mask.webp`,
    texture: `${base}/falcon-mask-texture.webp`,
    formula: ["Falcon of Light"],
    menace: [7, 8],
    origin: "Band of the Hawk",
    material: "White lacquer",
    weight: "2 kg",
    bearer: "Griffith",
    hue: "#e2ded6",
    note: "A beaked white mask with feathers swept back like blades. It hides the face of a man who meant to be a king.",
  },
  {
    id: "brand-of-sacrifice",
    name: "Brand of Sacrifice",
    src: `${base}/brand-of-sacrifice.webp`,
    texture: `${base}/brand-of-sacrifice-texture.webp`,
    formula: ["Mark of the damned"],
    menace: [6, 8],
    origin: "The Godhand",
    material: "Obsidian ink",
    weight: "Weightless",
    bearer: "The Branded",
    hue: "#e8210f",
    note: "A glowing sigil burned into the skin. It bleeds at dusk and calls every spirit to the one it marks.",
  },
];

/** the formula as plain text, for an accessible name or a live region */
export const formulaText = (f: Formula) =>
  f.map((p) => (typeof p === "string" ? p : p[0])).join("");

export const pad = (n: number) => String(n).padStart(2, "0");
