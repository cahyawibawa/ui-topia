"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { useCardStage } from "../clock";
import { Caption, EASE, Eyebrow, Swap, Widget } from "../widget";

const DAYS = ["20", "21", "21", "22"] as const;
const WEEKDAYS = ["Friday", "Saturday", "Saturday", "Sunday"] as const;

/** Each numeral layer paints its own two tones, so a clipped half carries the right shade. */
const FACE = {
  background:
    "linear-gradient(to bottom, var(--card) 50%, color-mix(in oklab, var(--muted) 70%, var(--card)) 50%)",
};
const HALF =
  "absolute inset-0 grid place-items-center text-[60px] leading-none font-medium tracking-[-0.04em] tabular-nums text-(--b-blue) [backface-visibility:hidden]";
const TOP = { ...FACE, clipPath: "inset(0 0 50% 0)" };
const BOTTOM = { ...FACE, clipPath: "inset(50% 0 0 0)" };

/** A split-flap numeral: the top half falls over the hinge, then the new bottom half lands. */
function Flip({ value }: { value: string }) {
  const reduce = useReducedMotion();
  const [state, setState] = useState({
    cur: value,
    prev: null as string | null,
    n: 0,
  });
  if (state.cur !== value) {
    setState({ cur: value, prev: reduce ? null : state.cur, n: state.n + 1 });
  }
  const { cur, prev, n } = state;

  return (
    <div
      role="img"
      aria-label={cur}
      className="relative h-[88px] w-full overflow-hidden rounded-2xl bg-card shadow-[0_0_0_1px_--theme(--color-black/7%),0_1px_2px_--theme(--color-black/6%),0_6px_12px_-6px_--theme(--color-black/12%)] [perspective:520px]"
    >
      <div aria-hidden className={HALF} style={TOP}>
        {cur}
      </div>
      <div aria-hidden className={HALF} style={BOTTOM}>
        {prev ?? cur}
      </div>
      {prev && (
        <>
          <motion.div
            key={`top-${n}`}
            aria-hidden
            className={HALF}
            style={{ ...TOP, transformOrigin: "50% 100%" }}
            initial={{ rotateX: 0 }}
            animate={{ rotateX: -90 }}
            transition={{ duration: 0.18, ease: [0.55, 0, 1, 0.45] }}
          >
            {prev}
          </motion.div>
          <motion.div
            key={`bottom-${n}`}
            aria-hidden
            className={HALF}
            style={{ ...BOTTOM, transformOrigin: "50% 0%" }}
            initial={{ rotateX: 90 }}
            animate={{ rotateX: 0 }}
            transition={{ delay: 0.18, duration: 0.26, ease: EASE }}
            onAnimationComplete={() =>
              setState((s) => (s.n === n ? { ...s, prev: null } : s))
            }
          >
            {cur}
          </motion.div>
        </>
      )}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/12 shadow-[0_1px_0_--theme(--color-white/60%)] dark:bg-black/40 dark:shadow-none"
      />
      <span
        aria-hidden
        className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2 size-1.5 rounded-full bg-black/12 dark:bg-white/15"
      />
      <span
        aria-hidden
        className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-2 size-1.5 rounded-full bg-black/12 dark:bg-white/15"
      />
    </div>
  );
}

/** The date flips on its middle hinge: Friday 20, Saturday 21, Sunday 22. */
export function DateFlip({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="justify-between">
      <div className="flex flex-col gap-1.5">
        <Eyebrow className="text-[15px]">
          <Swap>{WEEKDAYS[stage]}</Swap>
        </Eyebrow>
        <Caption>March</Caption>
      </div>
      <Flip value={DAYS[stage]} />
    </Widget>
  );
}
