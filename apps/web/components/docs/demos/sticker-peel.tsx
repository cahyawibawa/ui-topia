"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { stickerPeelScript } from "@/components/docs/demo-scripts";
import StickerPeel from "@/registry/ui/sticker-peel";

/** The component draws its own board and hint. The player adds a Play button that tours it. */
export function StickerPeelDemo() {
  return (
    <DemoPlayer script={stickerPeelScript} slug="sticker-peel">
      <StickerPeel />
    </DemoPlayer>
  );
}
