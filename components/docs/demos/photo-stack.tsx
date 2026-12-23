"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { photoStackScript } from "@/components/docs/demo-scripts";
import {
  hintsOf,
  TunableDemo,
  useTuning,
} from "@/components/docs/tunable-demo";
import PhotoStack, { TUNING_DEFAULTS } from "@/registry/ui/photo-stack";
import { photosAt } from "@/registry/ui/photo-stack/photos";

/** Where each knob sits in the panel, the range it moves over, and what it does. */
const KNOBS = {
  settleStiffness: {
    group: "pile",
    min: 100,
    max: 1000,
    step: 10,
    hint: "How hard the pile pulls a card back to rest. Higher snaps faster.",
  },
  settleDamping: {
    group: "pile",
    min: 5,
    max: 80,
    step: 1,
    hint: "How quickly that spring stops wobbling. Lower overshoots and rings.",
  },
  fan: {
    group: "pile",
    min: 1,
    max: 2.2,
    step: 0.05,
    hint: "How far the cards behind lean out under a pointer. 1 is not at all.",
  },
  twist: {
    group: "pile",
    min: 0,
    max: 0.15,
    step: 0.005,
    hint: "How much a card turns as you drag it, in degrees per pixel.",
  },
  throwMs: {
    group: "throw",
    min: 60,
    max: 600,
    step: 10,
    hint: "How long a thrown card takes to clear the pile, in milliseconds.",
  },
  throwShare: {
    group: "throw",
    min: 0.1,
    max: 0.6,
    step: 0.01,
    hint: "How far you drag, as a share of the card's width, to throw it.",
  },
  flick: {
    group: "throw",
    min: 100,
    max: 1500,
    step: 50,
    hint: "A flick faster than this, in pixels a second, throws the card however short.",
  },
  travelStiffness: {
    group: "carousel",
    min: 100,
    max: 1000,
    step: 10,
    hint: "How hard a card is pulled across the stage when a photo opens or closes.",
  },
  travelDamping: {
    group: "carousel",
    min: 5,
    max: 80,
    step: 1,
    hint: "How quickly that trip settles. Lower overshoots before it stops.",
  },
  pageShare: {
    group: "carousel",
    min: 0.05,
    max: 0.5,
    step: 0.01,
    hint: "How far you swipe, as a share of the photo's width, to turn the page.",
  },
} as const;

const HINTS = hintsOf(KNOBS);

/**
 * The component draws its own stage and hint. The player adds a Play button that
 * tours it, and the panel beside it tunes the springs and thresholds the tour
 * and the reader's own hands run through.
 */
export function PhotoStackDemo() {
  const {
    values: tuning,
    morph,
    snippet,
  } = useTuning("Photo stack", "photo-stack", TUNING_DEFAULTS, KNOBS);
  return (
    <TunableDemo
      hints={HINTS}
      morph={morph}
      snippet={snippet}
      title="Photo stack"
    >
      <DemoPlayer className="my-0" script={photoStackScript} slug="photo-stack">
        <PhotoStack photos={photosAt("/images/photo-stack")} tuning={tuning} />
      </DemoPlayer>
    </TunableDemo>
  );
}
