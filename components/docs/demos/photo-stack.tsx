"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { photoStackScript } from "@/components/docs/demo-scripts";
import { TunableDemo, useTuning } from "@/components/docs/tunable-demo";
import PhotoStack, { TUNING_DEFAULTS } from "@/registry/ui/photo-stack";
import { photosAt } from "@/registry/ui/photo-stack/photos";

/** Where each knob sits in the panel, and the range it moves over. */
const KNOBS = {
  settleStiffness: { group: "pile", min: 100, max: 1000, step: 10 },
  settleDamping: { group: "pile", min: 5, max: 80, step: 1 },
  fan: { group: "pile", min: 1, max: 2.2, step: 0.05 },
  twist: { group: "pile", min: 0, max: 0.15, step: 0.005 },
  throwMs: { group: "throw", min: 60, max: 600, step: 10 },
  throwShare: { group: "throw", min: 0.1, max: 0.6, step: 0.01 },
  flick: { group: "throw", min: 100, max: 1500, step: 50 },
  travelStiffness: { group: "carousel", min: 100, max: 1000, step: 10 },
  travelDamping: { group: "carousel", min: 5, max: 80, step: 1 },
  pageShare: { group: "carousel", min: 0.05, max: 0.5, step: 0.01 },
} as const;

/**
 * The component draws its own stage and hint. The player adds a Play button that
 * tours it, and the panel beside it tunes the springs and thresholds the tour
 * and the reader's own hands run through.
 */
export function PhotoStackDemo() {
  const tuning = useTuning(
    "Photo stack",
    "photo-stack",
    TUNING_DEFAULTS,
    KNOBS,
  );
  return (
    <TunableDemo title="Photo stack">
      <DemoPlayer className="my-0" script={photoStackScript} slug="photo-stack">
        <PhotoStack photos={photosAt("/images/photo-stack")} tuning={tuning} />
      </DemoPlayer>
    </TunableDemo>
  );
}
