"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { useCardStage } from "../clock";
import { EASE, Swap, Widget } from "../widget";

const ORIGINAL = "Back at six. Soup is in the fridge!";
const WRITTEN = "Gone to the market. Back by noon!";
const CAPTION = ["Ines, 09:40", "Writing…", "Writing…", "Ines, 12:05"] as const;
const KEY_MS = 38;

/** A sticky note: the old text is wiped, then the new text is written letter by letter. */
export function Note({ index }: { index: number }) {
  const { stage } = useCardStage(index);
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (stage < 2) {
      setTyped(0);
      return;
    }
    if (stage === 3 || reduce) {
      setTyped(WRITTEN.length);
      return;
    }
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setTyped(count);
      if (count >= WRITTEN.length) window.clearInterval(timer);
    }, KEY_MS);
    return () => window.clearInterval(timer);
  }, [stage, reduce]);

  const writing = stage === 2 && typed < WRITTEN.length;

  return (
    <Widget
      index={index}
      className="justify-between bg-linear-to-b from-[#fdeb9a] to-[#f8de72] text-neutral-900 shadow-[0_1px_1px_rgb(120_90_0/0.12),0_4px_8px_-2px_rgb(120_90_0/0.16),0_16px_24px_-12px_rgb(120_90_0/0.34)] [rotate:-1.4deg] after:absolute after:right-0 after:bottom-0 after:size-[22px] after:bg-linear-to-tl after:from-50% after:from-[#f6f6f4] after:to-50% after:to-[#c9ad3c] after:shadow-[-2px_-2px_4px_rgb(120_90_0/0.15)] dark:shadow-[0_8px_20px_-8px_rgb(0_0_0/0.6)]"
    >
      <div className="font-(family-name:--font-caveat) grid text-balance text-[27px] leading-[1.02]">
        <motion.p
          aria-hidden={stage !== 0}
          className="col-start-1 row-start-1"
          initial={false}
          animate={{
            clipPath: stage === 0 ? "inset(0 0 0 0%)" : "inset(0 0 0 100%)",
          }}
          transition={{ duration: reduce ? 0.15 : 0.35, ease: EASE }}
        >
          {ORIGINAL}
        </motion.p>
        <p className="col-start-1 row-start-1">
          {WRITTEN.slice(0, typed)}
          {writing && (
            <span
              aria-hidden
              className="ml-px inline-block h-[0.8em] w-0.5 translate-y-[0.08em] animate-pulse rounded-full bg-neutral-900/70"
            />
          )}
          <span aria-hidden className="opacity-0">
            {WRITTEN.slice(typed)}
          </span>
        </p>
      </div>
      <div className="flex items-center gap-2 font-medium text-[12px] text-neutral-900/60 tabular-nums">
        <span className="grid size-[18px] place-items-center rounded-full bg-neutral-900 font-semibold text-[#fdeb9a] text-[9px]">
          I
        </span>
        <Swap>{CAPTION[stage]}</Swap>
      </div>
    </Widget>
  );
}
