"use client";

import { UmbrellaIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";
import { useCardStage } from "../clock";
import { Caption, Headline, Swap, Widget } from "../widget";

const TITLE = [
  "Eat these first",
  "Strawberry milkshake",
  "Strawberry milkshake",
  "Broccoli cheese bake",
] as const;
const SUB = [
  "Milk is good until tonight",
  "10 min, uses 2 of these",
  "10 min, uses 2 of these",
  "25 min, uses 2 of these",
] as const;
const BUTTON = [
  "Find a recipe",
  "Next recipe",
  "Next recipe",
  "Close",
] as const;
const FOODS = [
  { emoji: "🥛", day: "Today" },
  { emoji: "🍓", day: "Tomorrow" },
  { emoji: "🥦", day: "Sunday" },
  { emoji: "🧀", day: "Thursday" },
];
/** Which foods the suggested recipe uses at each stage; the rest dim. */
const USED = [
  [0, 1, 2, 3],
  [0, 1],
  [0, 1],
  [2, 3],
] as const;

/** Food by the day it expires; a recipe lights the ones it uses. */
export function Recipe({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);

  return (
    <Widget index={index} className="col-span-2 justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Headline className="text-xl">
            <Swap>{TITLE[stage]}</Swap>
          </Headline>
          <Caption>
            <Swap>{SUB[stage]}</Swap>
          </Caption>
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="rounded-full"
          onClick={toggle}
        >
          <Swap>{BUTTON[stage]}</Swap>
        </Button>
      </div>
      <ul className="flex gap-2">
        {FOODS.map(({ emoji, day }, i) => (
          <li
            key={day}
            className={cn(
              "flex flex-1 flex-col items-center gap-1 transition-opacity duration-300",
              !(USED[stage] as readonly number[]).includes(i) && "opacity-30",
            )}
          >
            <span
              aria-hidden
              className="grid h-10 w-full place-items-center rounded-lg bg-muted/70 text-xl"
            >
              {emoji}
            </span>
            <span className="text-[10px] text-muted-foreground">{day}</span>
          </li>
        ))}
      </ul>
    </Widget>
  );
}

const HEAD = ["40 min", "27 min", "1 min", "Dry"] as const;
const SUBLINE = [
  "Rain until 11:30",
  "Rain until 11:30",
  "Rain until 11:30",
  "No rain until 15:00",
] as const;
const BARS = [3, 5, 8, 10, 12, 14, 13, 11, 9, 8, 6, 5, 4, 3, 2, 2, 1, 1];
/** How many bars have passed at each stage. */
const GONE = [0, 5, 13, 18] as const;

/** The next rain as bars; they fall away as it passes. */
export function Rain({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="justify-between">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Headline>
            <Swap>{HEAD[stage]}</Swap>
          </Headline>
          <span className="grid size-6 place-items-center rounded-full bg-amber-300 text-amber-950">
            <UmbrellaIcon weight="fill" className="size-3.5" aria-hidden />
          </span>
        </div>
        <Caption>
          <Swap>{SUBLINE[stage]}</Swap>
        </Caption>
      </div>
      <div aria-hidden className="flex h-10 items-end gap-0.5">
        {BARS.map((height, i) => (
          <span
            key={i}
            className={cn(
              "flex-1 rounded-sm bg-(--b-blue) transition-opacity duration-300",
              i < GONE[stage] && "opacity-15",
            )}
            style={{
              height: `${height * 7}%`,
              transitionDelay: `${i * 12}ms`,
            }}
          />
        ))}
      </div>
    </Widget>
  );
}
