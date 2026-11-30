"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { textRevealScript } from "@/components/docs/demo-scripts";
import TextReveal from "@/registry/ui/text-reveal";

/** The component draws its own stage and picker. The player adds a Play button that tours it. */
export function TextRevealDemo() {
  return (
    // the picker sits at the foot of the stage, so the captions go on top
    <DemoPlayer captionAt="top" script={textRevealScript} slug="text-reveal">
      <TextReveal />
    </DemoPlayer>
  );
}
