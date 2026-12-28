"use client";

import {
  BreadIcon,
  CheckIcon,
  CoffeeIcon,
  DropIcon,
  EggIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";
import { useCardStage } from "../clock";
import { Caption, Headline, Swap, Widget } from "../widget";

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
const GRID = [
  [1, 1, 0, 1, 0, 1, 1],
  [0, 1, 1, 0, 1, 0, 0],
  [1, 0, 1, 1, 0, 1, 0],
];
const DOT_COLORS = ["bg-red-500", "bg-amber-400", "bg-emerald-500"];
/** Where the outlined dose sits at each stage: [column, row]. */
const SELECTED = [
  [3, 1],
  [3, 2],
  [3, 2],
  [4, 0],
] as const;
const PITCH = 22;

/** The next dose, a week of doses beside it, and a ring that moves to the one that is due. */
export function Pills({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const [col, row] = SELECTED[stage];
  const taken = stage > 0;

  return (
    <Widget index={index} className="col-span-2 flex-row gap-4">
      <div className="flex flex-1 flex-col justify-between">
        <div className="flex flex-col gap-1.5">
          <Headline>
            <Swap>{TITLE[stage]}</Swap>
          </Headline>
          <Caption>
            <Swap>{TIME[stage]}</Swap>
          </Caption>
          <div className="flex h-4 items-center gap-2 text-[11px] text-muted-foreground">
            {DOSES[stage].map(([name, dot]) => (
              <span key={name} className="flex items-center gap-1">
                <span className={cn("size-1.5 rounded-full", dot)} />
                {name}
              </span>
            ))}
          </div>
        </div>
        <Button
          size="sm"
          variant={taken ? "secondary" : "default"}
          className="self-start rounded-full"
          onClick={toggle}
        >
          <Swap>{taken ? "Taken" : "Take"}</Swap>
        </Button>
      </div>
      <div aria-hidden className="relative flex flex-col gap-1.5 self-center">
        <div className="flex gap-1.5 text-[9px] text-muted-foreground">
          {DAYS.map((day, i) => (
            <span key={i} className="w-4 text-center">
              {day}
            </span>
          ))}
        </div>
        <div className="relative flex flex-col gap-1.5">
          {GRID.map((cells, r) => (
            <div key={r} className="flex gap-1.5">
              {cells.map((on, c) => (
                <span
                  key={c}
                  className="grid size-4 place-items-center rounded-full"
                >
                  {on ? (
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        DOT_COLORS[(r + c) % 3],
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
    </Widget>
  );
}

/** A trial about to charge: cancelling turns the red marker into a green tick. */
export function Trial({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const cancelled = stage > 0;

  return (
    <Widget index={index} className="justify-between">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="relative size-4">
            <span
              className={cn(
                "absolute inset-1 rounded-full bg-red-500 transition-opacity duration-200",
                cancelled && "opacity-0",
              )}
            />
            <span
              className={cn(
                "absolute inset-0 grid place-items-center rounded-full bg-emerald-500 text-white transition-opacity duration-200",
                !cancelled && "opacity-0",
              )}
            >
              <CheckIcon weight="bold" className="size-2.5" />
            </span>
          </span>
          <Headline className="text-lg">
            <Swap>{cancelled ? "Cancelled" : "1 day left"}</Swap>
          </Headline>
        </div>
        <Caption>
          <Swap>
            {cancelled ? "Yoga, nothing to pay" : "Yoga, then £12.99"}
          </Swap>
        </Caption>
      </div>
      <Button
        size="sm"
        variant={cancelled ? "secondary" : "default"}
        className="self-start rounded-full"
        onClick={toggle}
      >
        <Swap>{cancelled ? "Keep trial" : "Cancel trial"}</Swap>
      </Button>
    </Widget>
  );
}

const ITEMS = [
  { label: "Milk", Icon: DropIcon },
  { label: "Coffee", Icon: CoffeeIcon },
  { label: "Eggs", Icon: EggIcon },
  { label: "Bread", Icon: BreadIcon },
];

/** What is running low; the last item gets ticked off. */
export function Groceries({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="justify-between gap-3">
      <div className="font-semibold text-sm leading-none">Running low</div>
      <ul className="grid grid-cols-2 gap-2">
        {ITEMS.map(({ label, Icon }, i) => {
          const done = i < 3 || stage > 0;
          return (
            <li
              key={label}
              className="relative grid aspect-[5/4] place-items-center rounded-lg bg-muted/70"
            >
              <Icon className="size-5 text-muted-foreground" aria-hidden />
              <span className="sr-only">{label}</span>
              <span className="-top-1 -right-1 absolute size-4">
                <span
                  className={cn(
                    "absolute inset-0 grid place-items-center rounded-full bg-muted-foreground/30 text-foreground transition-[opacity,transform] duration-300 ease-(--ease-out-strong)",
                    done && "scale-75 opacity-0",
                  )}
                >
                  <PlusIcon weight="bold" className="size-2.5" />
                </span>
                <span
                  className={cn(
                    "absolute inset-0 grid place-items-center rounded-full bg-emerald-500 text-white transition-[opacity,transform] duration-300 ease-(--ease-out-strong)",
                    !done && "scale-75 opacity-0",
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
