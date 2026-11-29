import { readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Slugs that have a preview clip, read off `public/previews` rather than
 * declared in frontmatter, so a missing recording can never leave a card
 * playing nothing. A doc with no clip just shows the placeholder.
 */
const DIR = join(process.cwd(), "public/previews");

const clipNames = (): string[] => {
  try {
    return readdirSync(DIR)
      .filter((file) => file.endsWith(".mp4"))
      .map((file) => file.slice(0, -4));
  } catch {
    return [];
  }
};

export function previewSlugs(): Set<string> {
  return new Set(clipNames().filter((name) => !name.endsWith("-dark")));
}

/**
 * Slugs that were also recorded on the dark theme, as `<slug>-dark.mp4`. The
 * plain clip is the light one; a slug without a dark clip plays it in both.
 */
export function darkPreviewSlugs(): Set<string> {
  return new Set(
    clipNames()
      .filter((name) => name.endsWith("-dark"))
      .map((name) => name.slice(0, -"-dark".length)),
  );
}
