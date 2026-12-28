"use client";

import {
  CherriesIcon,
  JarLabelIcon,
  PizzaIcon,
  TreeIcon,
  UmbrellaIcon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { useCardStage } from "../clock";
import { Caption, Headline, Pill, Swap, Widget } from "../widget";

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
  {
    day: "Today",
    Icon: JarLabelIcon,
    tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
  },
  {
    day: "Tomorrow",
    Icon: CherriesIcon,
    tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
  },
  {
    day: "Sunday",
    Icon: TreeIcon,
    tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  {
    day: "Thursday",
    Icon: PizzaIcon,
    tone: "bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  },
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
  const used: readonly number[] = USED[stage];

  return (
    <Widget index={index} className="col-span-2 justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Headline className="text-[24px]">
            <Swap>{TITLE[stage]}</Swap>
          </Headline>
          <Caption>
            <Swap>{SUB[stage]}</Swap>
          </Caption>
        </div>
        <Pill variant="secondary" onClick={toggle}>
          <Swap>{BUTTON[stage]}</Swap>
        </Pill>
      </div>
      <ul className="grid grid-cols-4 gap-2.5">
        {FOODS.map(({ day, Icon, tone }, i) => (
          <li
            key={day}
            className={cn(
              "flex flex-col items-center gap-1.5 transition-[opacity,filter] duration-300",
              !used.includes(i) && "opacity-40 grayscale",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid h-12 w-full place-items-center rounded-xl",
                tone,
              )}
            >
              <Icon weight="duotone" className="size-6" />
            </span>
            <span className="text-[11px] text-muted-foreground leading-none">
              {day}
            </span>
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
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Headline>
            <Swap>{HEAD[stage]}</Swap>
          </Headline>
          <span className="grid size-7 place-items-center rounded-full bg-amber-300 text-amber-950 shadow-[inset_0_-1px_0_rgb(0_0_0/0.1)]">
            <UmbrellaIcon weight="fill" className="size-4" aria-hidden />
          </span>
        </div>
        <Caption>
          <Swap>{SUBLINE[stage]}</Swap>
        </Caption>
      </div>
      <div aria-hidden className="flex flex-col gap-1.5">
        <div className="flex h-11 items-end gap-[3px]">
          {BARS.map((height, i) => (
            <span
              key={`bar-${i + 1}`}
              className={cn(
                "flex-1 rounded-full bg-linear-to-t from-sky-300 to-(--b-blue) transition-opacity duration-300",
                i < GONE[stage] && "opacity-15",
              )}
              style={{
                height: `${height * 7}%`,
                transitionDelay: `${i * 12}ms`,
              }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
          <span>10:50</span>
          <span>11:30</span>
        </div>
      </div>
    </Widget>
  );
}
