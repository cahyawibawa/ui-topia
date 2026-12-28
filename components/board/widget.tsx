"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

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
        "board-card relative flex min-h-0 flex-col overflow-hidden rounded-2xl bg-card p-4 shadow-[0_0_0_1px_--theme(--color-black/6%),0_1px_2px_--theme(--color-black/4%),0_8px_20px_-12px_--theme(--color-black/12%)] dark:shadow-[0_0_0_1px_--theme(--color-white/8%)]",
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
        "font-semibold text-2xl tabular-nums leading-none tracking-tight",
        className,
      )}
      {...props}
    />
  );
}

function Caption({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("text-muted-foreground text-xs tabular-nums", className)}
      {...props}
    />
  );
}

/**
 * Swaps a line of text in place. The old text leaves while the new arrives, so
 * the card never resizes; reduced motion drops the travel and keeps the fade.
 */
function Swap({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const travel = reduce ? 0 : 6;
  return (
    <span className={cn("relative inline-flex", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={children}
          className="whitespace-nowrap"
          initial={{ opacity: 0, y: travel }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -travel }}
          transition={{ duration: 0.22, ease: EASE }}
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
    <div className={cn("relative", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={id}
          initial={{ opacity: 0, y: travel }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -travel }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export { Caption, Cross, Headline, Swap, Widget };
