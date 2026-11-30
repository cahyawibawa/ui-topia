"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { morphingToolbarScript } from "@/components/docs/demo-scripts";
import MorphingToolbar from "@/registry/ui/morphing-toolbar";

/** The component draws its own board and hint. The player adds a Play button that tours it. */
export function MorphingToolbarDemo() {
  return (
    <DemoPlayer
      captionAt="top"
      script={morphingToolbarScript}
      slug="morphing-toolbar"
    >
      <MorphingToolbar />
    </DemoPlayer>
  );
}
