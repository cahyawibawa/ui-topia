"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { specimenStackScript } from "@/components/docs/demo-scripts";
import SpecimenStack from "@/registry/ui/specimen-stack";
import { specimensAt } from "@/registry/ui/specimen-stack/specimens";

// one array for the page's life, so a re-render never hands the fan a new one
const SPECIMENS = specimensAt("/images/specimen-stack");

/** The component draws its own stage and hint. The player adds a Play button that tours it. */
export function SpecimenStackDemo() {
  return (
    <DemoPlayer script={specimenStackScript} slug="specimen-stack">
      <SpecimenStack specimens={SPECIMENS} />
    </DemoPlayer>
  );
}
