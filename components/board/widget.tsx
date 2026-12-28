"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

export const EASE = [0.23, 1, 0.32, 1] as const;

interface WidgetProps {
  index: number;
  className?: string;
  children: ReactNode;
}

/** A white card on the board. `index` sets where it lands in the entrance stagger. */
function Widget({ index, className, children }: WidgetProps) {
  return (
    <div
      data-slot="board-card"
      style={{ "--i": index } as CSSProperties}
      className={cn(
        "board-card relative flex min-h-0 flex-col overflow-hidden rounded-[20px] bg-card p-5 antialiased shadow-[0_0_0_1px_--theme(--color-black/5%),0_1px_1px_--theme(--color-black/3%),0_3px_6px_-2px_--theme(--color-black/4%),0_14px_28px_-14px_--theme(--color-black/12%)] dark:shadow-[0_0_0_1px_--theme(--color-white/8%)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The big line of a card: a count, a time, an amount. */
function Headline({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "font-semibold text-[28px] tabular-nums leading-none tracking-[-0.035em]",
        className,
      )}
      {...props}
    />
  );
}

function Caption({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "text-pretty text-[13px] text-muted-foreground tabular-nums leading-snug",
        className,
      )}
      {...props}
    />
  );
}

/** The small title a card carries when it has no headline of its own. */
function Eyebrow({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "font-semibold text-[13px] leading-none tracking-[-0.01em]",
        className,
      )}
      {...props}
    />
  );
}

/**
 * A black pill that is a real action. It presses in to 0.96 and holds a fixed
 * width, so a label that swaps never resizes it.
 */
function Pill({ className, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button
      size="lg"
      className={cn(
        "min-w-24 justify-center rounded-full px-4 font-medium text-[13px] transition-[transform,background-color,box-shadow] duration-150 ease-(--ease-out-strong) active:scale-[0.96] motion-reduce:active:scale-100",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Swaps a line of text in place. Old and new sit in the same grid cell, so they
 * share a baseline while one leaves and the other arrives; reduced motion drops
 * the travel and keeps the fade.
 */
function Swap({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const travel = reduce ? 0 : 5;
  return (
    <span className={cn("inline-grid", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={children}
          className="col-start-1 row-start-1 whitespace-nowrap"
          initial={{ opacity: 0, y: travel }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -travel }}
          transition={{ duration: 0.24, ease: EASE }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Crossfades whole pieces of a card (a button, a bubble) when `id` changes. */
function Cross({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const travel = reduce ? 0 : 6;
  return (
    <div className={cn("grid", className)}>
      <AnimatePresence initial={false}>
        <motion.div
          key={id}
          className="col-start-1 row-start-1"
          initial={{ opacity: 0, y: travel }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -travel }}
          transition={{ duration: 0.24, ease: EASE }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export { Caption, Cross, Eyebrow, Headline, Pill, Swap, Widget };
