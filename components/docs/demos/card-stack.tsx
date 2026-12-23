"use client";

import {
  hintsOf,
  TunableDemo,
  useTuning,
} from "@/components/docs/tunable-demo";
import CardStack from "@/registry/ui/card-stack";

const PALETTE = [
  [152, 190],
  [28, 350],
  [250, 200],
  [215, 320],
  [300, 60],
  [90, 20],
  [180, 280],
  [340, 120],
];

/** Gradient art for card `i`: two soft blobs on a tinted ground. */
function Art({ index }: { index: number }) {
  const [a, b] = PALETTE[index % PALETTE.length] ?? [200, 20];
  return (
    <div
      className="size-full"
      style={{
        background: `radial-gradient(70% 60% at 30% 28%, oklch(0.8 0.16 ${a}) 0%, transparent 70%), radial-gradient(60% 55% at 72% 74%, oklch(0.7 0.19 ${b}) 0%, transparent 72%), oklch(0.36 0.07 ${a})`,
      }}
    />
  );
}

/**
 * What the component does with no props, so a value left alone is not copied.
 * `cards` is the demo's own: how many are dealt.
 */
const DEFAULTS = { bounce: 0.3, scatter: 0, spread: 60, corner: 14, cards: 5 };

const KNOBS = {
  bounce: {
    group: "motion",
    min: 0,
    max: 1,
    step: 0.05,
    hint: "How much the cards wobble as they settle. 0 settles, and past about 0.5 they overshoot.",
  },
  scatter: {
    group: "motion",
    min: 0,
    max: 1,
    step: 0.05,
    hint: "A fixed, hand-dealt offset for each card. 0 is a tidy fan.",
  },
  spread: {
    group: "layout",
    min: 0,
    max: 120,
    step: 1,
    hint: "The total angle the fan opens to, in degrees.",
  },
  corner: {
    group: "layout",
    min: 0,
    max: 32,
    step: 1,
    hint: "The corner radius of every card, in pixels.",
  },
  cards: {
    group: "demo",
    min: 2,
    max: 8,
    step: 1,
    omit: true,
    hint: "How many cards are in the deck. This is for the demo, not a prop.",
  },
} as const;

const HINTS = hintsOf(KNOBS);

/**
 * The deck on a stage of its own, and a Tune button that opens the panel. Every
 * control but Cards is a prop of the component, so what Copy props gives you is
 * what goes in your code.
 */
export function CardStackDemo() {
  const { values: v, snippet } = useTuning(
    "Card stack",
    "card-stack",
    DEFAULTS,
    KNOBS,
    "props",
  );
  return (
    <TunableDemo hints={HINTS} snippet={snippet} title="Card stack">
      <div className="grid h-full min-h-80 place-items-center overflow-hidden rounded-2xl border bg-muted/40">
        {/* keyed by the count: a clicked card is remembered by its index, and
            removing the card at that index would leave every other one dimmed */}
        <CardStack
          bounce={v.bounce}
          corner={v.corner}
          key={v.cards}
          scatter={v.scatter}
          spread={v.spread}
        >
          {Array.from({ length: v.cards }, (_, i) => (
            <Art index={i} key={i} />
          ))}
        </CardStack>
      </div>
    </TunableDemo>
  );
}
