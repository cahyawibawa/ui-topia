"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { shelfDropScript } from "@/components/docs/demo-scripts";
import ShelfDrop from "@/registry/ui/shelf-drop";
import { printsAt } from "@/registry/ui/shelf-drop/items";

/** The component draws its own stage and hint. The player adds a Play button that tours it. */
export function ShelfDropDemo() {
  return (
    <DemoPlayer script={shelfDropScript} slug="shelf-drop">
      <ShelfDrop prints={printsAt("/images/shelf-drop")} />
    </DemoPlayer>
  );
}
