"use client";

import NumberFlow from "@number-flow/react";
import { cn } from "@/lib/utils";
import { useCardStage } from "../clock";
import { Caption, EASE, Headline, Pill, Swap, Widget } from "../widget";

const GBP = { style: "currency", currency: "GBP" } as const;
const GBP_WHOLE = { ...GBP, maximumFractionDigits: 0 } as const;
const GBP_CENTS = {
  ...GBP,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const;

const LINES: [string, number][] = [
  ["Bus", 1.75],
  ["Coffee", 3.45],
  ["Groceries", 13.8],
];
const LUNCH = 8;

/** The receipt's torn bottom edge: a row of teeth cut out of the paper. */
const TORN =
  "linear-gradient(#000 0 0) top / 100% calc(100% - 7px) no-repeat, conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) bottom / 10px 7px repeat-x";

/** Today's budget beside its receipt: the lunch line prints in and every figure rolls. */
export function Money({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const spent = LINES.reduce((sum, [, price]) => sum + price, 0);
  const added = stage > 0;
  const total = spent + (added ? LUNCH : 0);
  const left = 50 - Math.round(total);

  return (
    <Widget index={index} className="col-span-2 flex-row gap-5">
      <div className="flex flex-1 flex-col justify-between">
        <div className="flex flex-col gap-2">
          <Headline>
            <NumberFlow value={left} format={GBP_WHOLE} locales="en-GB" />
          </Headline>
          <Caption>Left of £50 today</Caption>
        </div>
        <div className="flex flex-col gap-3">
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full origin-left rounded-full bg-emerald-500 transition-transform duration-[600ms] ease-(--ease-out-strong) motion-reduce:duration-150"
              style={{ transform: `scaleX(${left / 50})` }}
            />
          </div>
          <Pill
            variant={added ? "secondary" : "default"}
            className="self-start"
            onClick={toggle}
          >
            <Swap>{added ? "Undo" : "Add expense"}</Swap>
          </Pill>
        </div>
      </div>
      <div
        aria-hidden
        className="flex-1 [filter:drop-shadow(0_1px_1px_rgb(0_0_0/0.08))_drop-shadow(0_8px_10px_rgb(0_0_0/0.07))]"
      >
        <div
          className="-rotate-[1.2deg] flex h-full flex-col justify-between bg-white px-3.5 pt-3 pb-5 font-mono text-[10.5px] text-neutral-600 leading-tight"
          style={{ mask: TORN, WebkitMask: TORN }}
        >
          <div className="flex flex-col gap-1">
            <div className="mb-1 flex justify-between border-neutral-300 border-b border-dashed pb-1.5 text-[9px] text-neutral-400 uppercase tracking-[0.12em]">
              <span>Today</span>
              <span>No. 0314</span>
            </div>
            {LINES.map(([name, price]) => (
              <Row key={name} name={name} price={price} />
            ))}
            <div
              className={cn(
                "transition-[opacity,transform] duration-300 motion-reduce:translate-y-0",
                added ? "opacity-100" : "translate-y-1.5 opacity-0",
              )}
              style={{
                transitionTimingFunction: `cubic-bezier(${EASE.join(",")})`,
              }}
            >
              <Row name="Lunch" price={LUNCH} />
            </div>
          </div>
          <div className="mt-1.5 flex justify-between border-neutral-300 border-t border-dashed pt-2 font-semibold text-neutral-900">
            <span>Total</span>
            <NumberFlow value={total} format={GBP_CENTS} locales="en-GB" />
          </div>
        </div>
      </div>
    </Widget>
  );
}

function Row({ name, price }: { name: string; price: number }) {
  return (
    <div className="flex justify-between tabular-nums">
      <span>{name}</span>
      <span>£{price.toFixed(2)}</span>
    </div>
  );
}

const OWED = [24, 6, 6, 0] as const;
const CAPTION = [
  "Flatmates owe you",
  "Flatmates owe you",
  "Flatmates owe you",
  "All settled",
] as const;
/** What each flatmate owes at each stage; a negative is what you owe them. */
const FLATMATES = [
  {
    who: "A",
    tint: "bg-rose-100 text-rose-700",
    amount: [18, 6, 6, 0] as const,
  },
  {
    who: "J",
    tint: "bg-sky-100 text-sky-700",
    amount: [12, 0, 0, 0] as const,
  },
  {
    who: "M",
    tint: "bg-amber-100 text-amber-700",
    amount: [-6, 0, 0, 0] as const,
  },
];

/** What flatmates owe, and the bars that shrink as they pay. */
export function Costs({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="justify-between">
      <div className="flex flex-col gap-2">
        <Headline>
          <NumberFlow value={OWED[stage]} format={GBP_WHOLE} locales="en-GB" />
        </Headline>
        <Caption>
          <Swap>{CAPTION[stage]}</Swap>
        </Caption>
      </div>
      <div aria-hidden className="flex flex-col gap-2">
        {FLATMATES.map(({ who, tint, amount }) => {
          const value = amount[stage];
          return (
            <div key={who} className="flex items-center gap-2">
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full font-semibold text-[10px]",
                  tint,
                )}
              >
                {who}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full origin-left rounded-full transition-[transform,background-color] duration-[600ms] ease-(--ease-out-strong) motion-reduce:duration-150",
                    value < 0 ? "bg-red-500" : "bg-emerald-500",
                  )}
                  style={{ transform: `scaleX(${Math.abs(value) / 18})` }}
                />
              </div>
              <NumberFlow
                value={value}
                format={GBP_WHOLE}
                locales="en-GB"
                className="w-8 text-right font-medium text-[11px] text-muted-foreground"
              />
            </div>
          );
        })}
      </div>
    </Widget>
  );
}
