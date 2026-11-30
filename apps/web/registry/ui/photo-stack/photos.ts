/**
 * Adapted from the photo-stack lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

/**
 * The six pictures in the pile.
 *
 * Each is a public-domain work from the Metropolitan Museum of Art's Open Access
 * collection (CC0), cropped to a 4:5 portrait, softened, saturated and grained
 * so a plate, a print and a piece of jewellery read as one set of pictures. They
 * are files on the UI/TOPIA site, so the component ships no image weight of its
 * own; pass `photos` to stand your own on the pile.
 *
 * A raster is the right thing here and a drawn SVG was not: a card resizes on
 * every frame of an open and a close, and a raster is decoded once and scaled by
 * the compositor, where an SVG is rasterised again at each new size.
 *
 * The sources, for the record:
 *   Hawkmoth        Nicolaas Struyk, "A Moth", Met 400112
 *   Iris            Goodwin & Company, "Iris (Iris Germanica)", 1890, Met 400593
 *   Turquoise wave  Christopher Dresser, "Wave bowl", ca. 1880, Met 210899
 *   Peacock feather "Peacock feather brooch", late 19th century, Met 719116
 *   Mountain mist   Soga Shōhaku, "Mountain Landscape", ca. 1761-63, Met 49079
 *   Phoenix         "Rank Badge with Peacock", 18th century, Met 69078
 */

/** every default photo's own box, in px, a 4:5 portrait */
export const PHOTO_W = 576;
export const PHOTO_H = 720;
export const DEFAULT_ASPECT = PHOTO_W / PHOTO_H;

export interface Photo {
  id: string;
  /** the alt text and the caption, in sentence case */
  title: string;
  /** an image URL or data URI */
  src: string;
}

/** where the default pictures are hosted */
const HOSTED = "https://uitopia.vercel.app/images/photo-stack";

/**
 * The default pile, read from a folder. The component uses the hosted copy, and
 * the docs pass their own `/images/photo-stack` so the page works before a deploy.
 */
export const photosAt = (base: string): readonly Photo[] => [
  { id: "moth", title: "Hawkmoth", src: `${base}/moth.webp` },
  { id: "iris", title: "Iris", src: `${base}/iris.webp` },
  { id: "wave", title: "Turquoise wave", src: `${base}/wave.webp` },
  { id: "feather", title: "Peacock feather", src: `${base}/feather.webp` },
  { id: "mountain", title: "Mountain mist", src: `${base}/mountain.webp` },
  { id: "phoenix", title: "Phoenix", src: `${base}/phoenix.webp` },
];

export const PHOTOS: readonly Photo[] = photosAt(HOSTED);
