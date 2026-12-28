"use client";

import {
  BreadIcon,
  CheckIcon,
  CoffeeIcon,
  EggIcon,
  JarLabelIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { useCardStage } from "../clock";
import { Caption, Eyebrow, Headline, Pill, Swap, Widget } from "../widget";

const TITLE = ["2 pills", "1 pill", "1 pill", "All taken"] as const;
const TIME = [
  "13:00, with lunch",
  "21:00, before bed",
  "21:00, before bed",
  "Next at 08:00",
] as const;
const DOSES = [
  [
    ["Iron", "bg-red-500"],
    ["B12", "bg-amber-400"],
  ],
  [["Magnesium", "bg-emerald-500"]],
  [["Magnesium", "bg-emerald-500"]],
  [["Vitamin D", "bg-sky-500"]],
] as const;
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
/** One row per time of day, one colour per pill: [label, colour, days it is due]. */
const ROWS = [
  ["AM", "red", [1, 1, 0, 1, 1, 0, 1]],
  ["Noon", "amber", [1, 0, 1, 1, 0, 1, 0]],
  ["PM", "emerald", [1, 1, 1, 0, 1, 0, 1]],
] as const;
const TONE = {
  red: ["bg-red-500", "ring-red-500/45"],
  amber: ["bg-amber-400", "ring-amber-400/55"],
  emerald: ["bg-emerald-500", "ring-emerald-500/45"],
} as const;
/** Where the outlined dose sits at each stage: [column, row]. */
const SELECTED = [
  [3, 1],
  [3, 2],
  [3, 2],
  [4, 0],
] as const;
const PITCH = 24;

/** The next dose, a week of doses beside it, and a ring that moves to the one that is due. */
export function Pills({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const [col, row] = SELECTED[stage];
  const taken = stage > 0;

  return (
    <Widget index={index} className="col-span-2 flex-row gap-5">
      <div className="flex flex-1 flex-col justify-between">
        <div className="flex flex-col gap-2">
          <Headline>
            <Swap>{TITLE[stage]}</Swap>
          </Headline>
          <Caption>
            <Swap>{TIME[stage]}</Swap>
          </Caption>
          <div className="flex h-6 items-center gap-1.5">
            {DOSES[stage].map(([name, dot]) => (
              <span
                key={name}
                className="flex items-center gap-1.5 rounded-full bg-muted px-2 py-1 font-medium text-[11px] leading-none"
              >
                <span className={cn("size-1.5 rounded-full", dot)} />
                {name}
              </span>
            ))}
          </div>
        </div>
        <Pill
          variant={taken ? "secondary" : "default"}
          className="self-start"
          onClick={toggle}
        >
          <Swap>{taken ? "Taken" : "Take"}</Swap>
        </Pill>
      </div>
      <div aria-hidden className="flex items-center gap-2 self-center">
        <div className="flex flex-col gap-2 pt-[19px] text-[9px] text-muted-foreground leading-4">
          {ROWS.map(([label]) => (
            <span key={label}>{label}</span>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2 text-[9px] text-muted-foreground">
            {DAYS.map((day, i) => (
              <span key={`day-${i + 1}`} className="w-4 text-center">
                {day}
              </span>
            ))}
          </div>
          <div className="relative flex flex-col gap-2">
            {ROWS.map(([label, tone, due], r) => (
              <div key={label} className="flex gap-2">
                {due.map((on, c) => (
                  <span
                    key={`${label}-${c + 1}`}
                    className="grid size-4 place-items-center"
                  >
                    {on ? (
                      <span
                        className={cn(
                          "size-2.5 rounded-full transition-colors duration-300",
                          c < col || (c === col && r < row)
                            ? TONE[tone][0]
                            : cn(
                                "bg-transparent ring-[1.5px] ring-inset",
                                TONE[tone][1],
                              ),
                        )}
                      />
                    ) : null}
                  </span>
                ))}
              </div>
            ))}
            <span
              className="absolute top-0 left-0 size-4 rounded-full ring-(--b-blue) ring-2 transition-transform duration-500 ease-(--ease-out-strong) motion-reduce:duration-150"
              style={{
                transform: `translate(${col * PITCH}px, ${row * PITCH}px)`,
              }}
            />
          </div>
        </div>
      </div>
    </Widget>
  );
}

/** A trial about to charge: cancelling turns the red marker into a green tick. */
export function Trial({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const cancelled = stage > 0;

  return (
    <Widget index={index} className="justify-between">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="relative size-5 shrink-0">
            <span
              className={cn(
                "absolute inset-[5px] rounded-full bg-red-500 transition-opacity duration-200",
                cancelled && "opacity-0",
              )}
            />
            <span
              className={cn(
                "absolute inset-0 grid place-items-center rounded-full bg-emerald-500 text-white transition-[opacity,transform] duration-300 ease-(--ease-out-strong)",
                !cancelled && "scale-50 opacity-0",
              )}
            >
              <CheckIcon weight="bold" className="size-3" />
            </span>
          </span>
          <Headline className="text-[22px]">
            <Swap>{cancelled ? "Cancelled" : "1 day left"}</Swap>
          </Headline>
        </div>
        <Caption>
          <Swap>
            {cancelled ? "Yoga, nothing to pay" : "Yoga, then £12.99"}
          </Swap>
        </Caption>
      </div>
      <div className="flex flex-col gap-3">
        <div aria-hidden className="flex gap-1">
          {Array.from({ length: 7 }, (_, i) => (
            <span
              key={`day-${i + 1}`}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-300",
                i < 6 && !cancelled ? "bg-foreground" : "bg-muted",
              )}
            />
          ))}
        </div>
        <Pill
          variant={cancelled ? "secondary" : "default"}
          className="self-start"
          onClick={toggle}
        >
          <Swap>{cancelled ? "Keep trial" : "Cancel trial"}</Swap>
        </Pill>
      </div>
    </Widget>
  );
}

const ITEMS = [
  {
    label: "Milk",
    Icon: JarLabelIcon,
    tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
  },
  {
    label: "Coffee",
    Icon: CoffeeIcon,
    tone: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
  {
    label: "Eggs",
    Icon: EggIcon,
    tone: "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300",
  },
  {
    label: "Bread",
    Icon: BreadIcon,
    tone: "bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  },
];

/** What is running low; the last item gets ticked off. */
export function Groceries({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="justify-between gap-3">
      <div className="flex flex-col gap-1.5">
        <Eyebrow className="text-[15px]">Running low</Eyebrow>
        <Caption>
          <Swap>{stage > 0 ? "All stocked" : "1 left to buy"}</Swap>
        </Caption>
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {ITEMS.map(({ label, Icon, tone }, i) => {
          const done = i < 3 || stage > 0;
          return (
            <li
              key={label}
              className={cn(
                "relative flex aspect-[6/5] flex-col items-center justify-center gap-1 rounded-xl",
                tone,
              )}
            >
              <Icon weight="duotone" className="size-6" aria-hidden />
              <span className="font-medium text-[10px] leading-none">
                {label}
              </span>
              <span className="-top-1 -right-1 absolute size-[18px]">
                <span
                  className={cn(
                    "absolute inset-0 grid place-items-center rounded-full bg-foreground text-background ring-2 ring-card transition-[opacity,transform] duration-300 ease-(--ease-out-strong)",
                    done && "scale-50 opacity-0",
                  )}
                >
                  <PlusIcon weight="bold" className="size-2.5" />
                </span>
                <span
                  className={cn(
                    "absolute inset-0 grid place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-card transition-[opacity,transform] duration-300 ease-(--ease-out-strong)",
                    !done && "scale-50 opacity-0",
                  )}
                >
                  <CheckIcon weight="bold" className="size-2.5" />
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </Widget>
  );
}
