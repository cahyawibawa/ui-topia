"use client";

import NumberFlow from "@number-flow/react";
import { Button } from "@/registry/ui/button";
import { useCardStage } from "../clock";
import { Caption, Headline, Swap, Widget } from "../widget";

const GLASSES = 8;
const FILLED = [3, 4, 4, 5] as const;
const NEXT = ["11:00", "12:30", "12:30", "14:00"] as const;

/** Eight glasses that fill from the bottom; `Add glass` takes the next one by hand. */
export function Water({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const count = FILLED[stage];

  return (
    <Widget index={index} className="col-span-2 justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Headline>
            <NumberFlow value={count} /> of {GLASSES}
          </Headline>
          <Caption>
            Next glass at <Swap>{NEXT[stage]}</Swap>
          </Caption>
        </div>
        <Button size="sm" className="rounded-full" onClick={toggle}>
          Add glass
        </Button>
      </div>
      <div
        role="img"
        aria-label={`${count} of ${GLASSES} glasses`}
        className="flex items-end gap-1.5"
      >
        {Array.from({ length: GLASSES }, (_, i) => (
          <div
            key={i}
            className="relative h-12 flex-1 overflow-hidden rounded-t-sm rounded-b-lg bg-muted shadow-[inset_0_0_0_1px_--theme(--color-black/6%)]"
          >
            <div
              className="absolute inset-0 origin-bottom bg-(--b-blue) transition-transform duration-500 ease-(--ease-out-strong) motion-reduce:duration-150"
              style={{ transform: `scaleY(${i < count ? 0.8 : 0})` }}
            />
            {i === count && (
              <span className="absolute inset-0 grid place-items-center text-(--b-blue) text-sm">
                +
              </span>
            )}
          </div>
        ))}
      </div>
    </Widget>
  );
}
