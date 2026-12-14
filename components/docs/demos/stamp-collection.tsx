"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { stampCollectionScript } from "@/components/docs/demo-scripts";
import StampCollection from "@/registry/ui/stamp-collection";

/** The collection draws its own stage. The player adds a Play button that tours it. */
export function StampCollectionDemo() {
  return (
    <DemoPlayer script={stampCollectionScript} slug="stamp-collection">
      <StampCollection imageBase="/images/stamp-collection" />
    </DemoPlayer>
  );
}
