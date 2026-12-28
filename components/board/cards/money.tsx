"use client";

import NumberFlow from "@number-flow/react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/registry/ui/avatar";
import { Button } from "@/registry/ui/button";
import { useCardStage } from "../clock";
import { Caption, EASE, Headline, Swap, Widget } from "../widget";

const GBP = { style: "currency", currency: "GBP" } as const;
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

/** Today's budget beside its receipt: the lunch line prints in and every figure rolls. */
export function Money({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const spent = LINES.reduce((sum, [, price]) => sum + price, 0);
  const added = stage > 0;
  const total = spent + (added ? LUNCH : 0);
  const left = 50 - Math.round(total);

  return (
    <Widget index={index} className="col-span-2 flex-row gap-4">
      <div className="flex flex-1 flex-col justify-between">
        <div className="flex flex-col gap-1.5">
          <Headline>
            <NumberFlow value={left} format={GBP} locales="en-GB" />
          </Headline>
          <Caption>Left of £50 today</Caption>
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full origin-left rounded-full bg-emerald-500 transition-transform duration-500 ease-(--ease-out-strong) motion-reduce:duration-150"
              style={{ transform: `scaleX(${left / 50})` }}
            />
          </div>
          <Button
            size="sm"
            variant={added ? "secondary" : "default"}
            className="self-start rounded-full"
            onClick={toggle}
          >
            <Swap>{added ? "Undo" : "Add expense"}</Swap>
          </Button>
        </div>
      </div>
      <div
        aria-hidden
        className="flex flex-1 flex-col justify-between rounded-lg bg-muted/60 px-3 py-2.5 font-mono text-[11px] leading-tight"
      >
        <div className="flex flex-col gap-1.5">
          {LINES.map(([name, price]) => (
            <Row key={name} name={name} price={price} />
          ))}
          <div
            className={cn(
              "transition-[opacity,transform] duration-300 motion-reduce:translate-y-0",
              added ? "opacity-100" : "translate-y-1 opacity-0",
            )}
            style={{
              transitionTimingFunction: `cubic-bezier(${EASE.join(",")})`,
            }}
          >
            <Row name="Lunch" price={LUNCH} />
          </div>
        </div>
        <div className="flex justify-between border-t border-dashed pt-1.5 font-semibold">
          <span>Total</span>
          <NumberFlow value={total} format={GBP_CENTS} locales="en-GB" />
        </div>
      </div>
    </Widget>
  );
}

function Row({ name, price }: { name: string; price: number }) {
  return (
    <div className="flex justify-between text-muted-foreground tabular-nums">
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
const BARS: {
  who: string;
  scale: readonly [number, number, number, number];
}[] = [
  { who: "A", scale: [0.9, 0.3, 0.3, 0] },
  { who: "J", scale: [0.6, 0.3, 0.3, 0] },
  { who: "M", scale: [0.3, 0.3, 0.3, 0] },
];

/** What flatmates owe, and the bars that shrink as they pay. */
export function Costs({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="justify-between">
      <div className="flex flex-col gap-1.5">
        <Headline>
          <NumberFlow value={OWED[stage]} format={GBP} locales="en-GB" />
        </Headline>
        <Caption>
          <Swap>{CAPTION[stage]}</Swap>
        </Caption>
      </div>
      <div aria-hidden className="flex flex-col gap-1.5">
        {BARS.map(({ who, scale }) => (
          <div key={who} className="flex items-center gap-2">
            <Avatar className="size-4">
              <AvatarFallback className="text-[8px]">{who}</AvatarFallback>
            </Avatar>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full origin-left rounded-full bg-emerald-500 transition-transform duration-500 ease-(--ease-out-strong) motion-reduce:duration-150"
                style={{ transform: `scaleX(${scale[stage]})` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Widget>
  );
}
