"use client";

import NumberFlow from "@number-flow/react";
import { useId } from "react";
import { useCardStage } from "../clock";
import { Caption, Headline, Pill, Swap, Widget } from "../widget";

const GLASSES = 8;
const FILLED = [3, 4, 4, 5] as const;
const NEXT = ["11:00", "12:30", "12:30", "14:00"] as const;
const AXIS = ["07:40", "11:00", "14:00", "17:00"];

/** A tapered tumbler in a 28 by 56 box. */
const GLASS = "M3 1.5h22l-2.6 48.2a5 5 0 0 1-5 4.8h-6.8a5 5 0 0 1-5-4.8z";

function Glass({
  clip,
  filled,
  next,
}: {
  clip: string;
  filled: boolean;
  next: boolean;
}) {
  return (
    <svg
      viewBox="0 0 28 56"
      className="h-full flex-1 overflow-visible"
      aria-hidden
    >
      <path d={GLASS} className="fill-muted" />
      <g clipPath={`url(#${clip})`}>
        <g
          className="transition-transform duration-[650ms] ease-(--ease-out-strong) motion-reduce:duration-150"
          style={{
            transform: `translateY(${filled ? 18 : 105}%)`,
            transformBox: "fill-box",
          }}
        >
          <rect
            x="0"
            y="0"
            width="28"
            height="64"
            className="fill-(--b-blue)"
          />
          <rect x="0" y="0" width="28" height="2.5" className="fill-white/35" />
        </g>
      </g>
      <path
        d={GLASS}
        fill="none"
        strokeWidth="1.25"
        strokeDasharray={next ? "3 3" : undefined}
        className={
          next ? "stroke-(--b-blue)" : "stroke-black/10 dark:stroke-white/15"
        }
      />
      {next && (
        <path
          d="M14 22v12M8 28h12"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="stroke-(--b-blue)"
        />
      )}
    </svg>
  );
}

/** Eight glasses that fill from the bottom; `Add glass` takes the next one by hand. */
export function Water({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const count = FILLED[stage];
  const clip = `${useId()}-glass`;

  return (
    <Widget index={index} className="col-span-2 justify-between">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <clipPath id={clip}>
            <path d={GLASS} />
          </clipPath>
        </defs>
      </svg>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Headline>
            <NumberFlow value={count} /> of {GLASSES}
          </Headline>
          <Caption>
            Next glass at{" "}
            <Swap className="font-medium text-foreground">{NEXT[stage]}</Swap>
          </Caption>
        </div>
        <Pill onClick={toggle}>Add glass</Pill>
      </div>
      <div className="flex flex-col gap-2">
        <div
          role="img"
          aria-label={`${count} of ${GLASSES} glasses`}
          className="flex h-14 items-end gap-2"
        >
          {Array.from({ length: GLASSES }, (_, i) => (
            <Glass
              key={`glass-${i + 1}`}
              clip={clip}
              filled={i < count}
              next={i === count}
            />
          ))}
        </div>
        <div
          aria-hidden
          className="flex justify-between text-[10px] text-muted-foreground tabular-nums"
        >
          {AXIS.map((time) => (
            <span key={time}>{time}</span>
          ))}
        </div>
      </div>
    </Widget>
  );
}
