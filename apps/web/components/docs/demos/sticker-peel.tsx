"use client";

import StickerPeel from "@/registry/ui/sticker-peel";

/** The component draws its own board and hint. */
export function StickerPeelDemo() {
  return (
    <figure className="not-prose my-8" data-preview-target="sticker-peel">
      <StickerPeel />
    </figure>
  );
}
