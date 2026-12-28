"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { useCardStage } from "../clock";
import { Caption, Swap, Widget } from "../widget";

const DAYS = ["20", "21", "21", "22"] as const;
const WEEKDAYS = ["Friday", "Saturday", "Saturday", "Sunday"] as const;

const HALF =
  "absolute inset-0 grid place-items-center text-[56px] leading-none font-light tabular-nums text-(--b-blue)";
const TOP = { clipPath: "inset(0 0 50% 0)" };
const BOTTOM = { clipPath: "inset(50% 0 0 0)" };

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
      className="relative h-[72px] w-full rounded-xl bg-muted/60 [perspective:420px]"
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
            transition={{ duration: 0.18, ease: "easeIn" }}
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
            transition={{
              delay: 0.18,
              duration: 0.24,
              ease: [0.23, 1, 0.32, 1],
            }}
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
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/10 dark:bg-white/10"
      />
    </div>
  );
}

/** The date flips on its middle hinge: Friday 20, Saturday 21, Sunday 22. */
export function DateFlip({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="justify-between">
      <div className="flex flex-col gap-1">
        <div className="font-semibold text-sm leading-none">
          <Swap>{WEEKDAYS[stage]}</Swap>
        </div>
        <Caption>March</Caption>
      </div>
      <Flip value={DAYS[stage]} />
    </Widget>
  );
}
