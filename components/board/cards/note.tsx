"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "@/registry/ui/avatar";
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

  return (
    <Widget
      index={index}
      className="justify-between bg-(--b-note) text-neutral-900 after:absolute after:right-0 after:bottom-0 after:size-[18px] after:bg-linear-to-tl after:from-50% after:from-card after:to-50% after:to-black/15"
    >
      <div className="font-(family-name:--font-caveat) grid text-[23px] leading-[1.05]">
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
          <span aria-hidden className="opacity-0">
            {WRITTEN.slice(typed)}
          </span>
        </p>
      </div>
      <div className="flex items-center gap-1.5 text-[11px] text-neutral-900/60 tabular-nums">
        <Avatar className="size-4">
          <AvatarFallback className="bg-black/10 text-[8px] text-neutral-900">
            I
          </AvatarFallback>
        </Avatar>
        <Swap>{CAPTION[stage]}</Swap>
      </div>
    </Widget>
  );
}
