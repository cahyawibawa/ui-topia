"use client";

import { useState } from "react";
import { DemoToggle } from "@/components/docs/demo";
import { DemoPlayer } from "@/components/docs/demo-player";
import { stickerPeelScript } from "@/components/docs/demo-scripts";
import StickerPeel from "@/registry/ui/sticker-peel";
import { ICONS } from "@/registry/ui/sticker-peel/motifs";
import { STREETWEAR } from "@/registry/ui/sticker-peel/streetwear";

const SETS = { streetwear: STREETWEAR, icons: ICONS } as const;

/** The component draws its own board and hint. A toggle swaps the set, and the player tours it. */
export function StickerPeelDemo() {
  const [set, setSet] = useState<keyof typeof SETS>("streetwear");

  return (
    <DemoPlayer script={stickerPeelScript} slug="sticker-peel">
      <StickerPeel stickers={SETS[set]} />
      <div className="mt-3 flex justify-center">
        <DemoToggle
          onChange={setSet}
          options={[
            { value: "streetwear", label: "Streetwear" },
            { value: "icons", label: "Icons" },
          ]}
          value={set}
        />
      </div>
    </DemoPlayer>
  );
}
