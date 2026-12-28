"use client";

import {
  BackpackIcon,
  HeadphonesIcon,
  KeyIcon,
  SpeakerHighIcon,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { useCardStage } from "../clock";
import {
  Caption,
  Cross,
  Eyebrow,
  Headline,
  Pill,
  Swap,
  Widget,
} from "../widget";

/** A message from Mum: `Yes` answers it by hand, and her reply lands on the second change. */
export function Message({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const view = stage === 0 ? "ask" : stage === 3 ? "reply" : "yes";

  return (
    <Widget index={index} className="justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rose-100 font-semibold text-[13px] text-rose-700">
          M
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between text-[12px] tabular-nums leading-none">
            <span className="font-semibold">Mum</span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              10:02
              <span
                className={cn(
                  "size-1.5 rounded-full bg-(--b-blue) transition-opacity duration-300",
                  stage > 0 && "opacity-0",
                )}
              />
            </span>
          </div>
          <p className="text-balance font-medium text-[14px] leading-snug">
            Dinner with us on Sunday?
          </p>
        </div>
      </div>
      <Cross id={view} className="min-h-9">
        {view === "ask" && (
          <div className="flex gap-2">
            <Pill
              variant="secondary"
              className="min-w-0 flex-1"
              onClick={toggle}
            >
              No
            </Pill>
            <Pill className="min-w-0 flex-1" onClick={toggle}>
              Yes
            </Pill>
          </div>
        )}
        {view === "yes" && (
          <Pill className="w-full" onClick={toggle}>
            Yes, see you!
          </Pill>
        )}
        {view === "reply" && (
          <p className="w-fit rounded-2xl rounded-bl-md bg-muted px-3.5 py-2 text-[13px] leading-snug">
            Lovely! I'll make lasagne.
          </p>
        )}
      </Cross>
    </Widget>
  );
}

const MEETING = ["25 min", "18 min", "4 min", "Now"] as const;
const MEETING_SUB = [
  "Design review, 10:30",
  "Design review, 10:30",
  "Design review, 10:30",
  "Until 11:15, Room 4",
] as const;
/** Where the now-line sits on the day bar, as a percentage of its width. */
const NOW = [10, 22, 46, 54] as const;
const BLOCKS = [
  {
    left: 6,
    width: 18,
    label: "Sync",
    color:
      "bg-neutral-900 text-white dark:bg-neutral-200 dark:text-neutral-900",
  },
  {
    left: 40,
    width: 24,
    label: "Review",
    color: "bg-amber-400 text-amber-950",
  },
  { left: 72, width: 16, label: "Lunch", color: "bg-emerald-500 text-white" },
];

/** A countdown to the next meeting, with the day laid out below and a line that crosses it. */
export function Meeting({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="col-span-2 justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Headline>
            <Swap>{MEETING[stage]}</Swap>
          </Headline>
          <Caption>
            <Swap>{MEETING_SUB[stage]}</Swap>
          </Caption>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-muted py-1 pr-2.5 pl-1 font-medium text-[11px] leading-none">
          <span className="grid size-5 place-items-center rounded-full bg-sky-100 font-semibold text-[10px] text-sky-700">
            A
          </span>
          Lunch with Ava 12:30
        </span>
      </div>
      <div aria-hidden className="flex flex-col gap-1.5">
        <div className="relative h-9 rounded-xl bg-muted/70">
          {BLOCKS.map(({ left, width, label, color }) => (
            <span
              key={label}
              className={cn(
                "absolute inset-y-1.5 grid place-items-center rounded-lg font-medium text-[10px] leading-none",
                color,
              )}
              style={{ left: `${left}%`, width: `${width}%` }}
            >
              {label}
            </span>
          ))}
          <div
            className="absolute inset-0 transition-transform duration-700 ease-(--ease-out-strong) motion-reduce:duration-150"
            style={{ transform: `translateX(${NOW[stage]}%)` }}
          >
            <span className="-top-1 -bottom-1 -translate-x-1/2 absolute left-0 w-0.5 rounded-full bg-red-500">
              <span className="-top-0.5 -translate-x-1/2 absolute left-1/2 size-2 rounded-full bg-red-500" />
            </span>
          </div>
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
          {["9", "12", "15", "18"].map((hour) => (
            <span key={hour}>{hour}</span>
          ))}
        </div>
      </div>
    </Widget>
  );
}

const THINGS = [
  {
    label: "Keys",
    Icon: KeyIcon,
    tone: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
    sub: ["Kitchen", "Ringing", "Ringing", "Found"],
  },
  {
    label: "Backpack",
    Icon: BackpackIcon,
    tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
    sub: ["In the car", "In the car", "In the car", "In the car"],
  },
  {
    label: "Headphones",
    Icon: HeadphonesIcon,
    tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
    sub: ["Home", "Home", "Home", "Left at work"],
  },
] as const;

/** Where the keys, bag and headphones are. The keys wobble while they ring. */
export function Lost({ index }: { index: number }) {
  const { stage } = useCardStage(index);
  const reduce = useReducedMotion();
  const ringing = stage === 1 || stage === 2;

  return (
    <Widget index={index} className="col-span-2 justify-between">
      <Eyebrow className="text-[15px]">Your things</Eyebrow>
      <ul className="grid grid-cols-3 gap-2.5">
        {THINGS.map(({ label, Icon, tone, sub }, i) => (
          <li key={label} className="flex flex-col items-center gap-2">
            <div
              className={cn(
                "relative grid h-16 w-full place-items-center rounded-2xl",
                tone,
              )}
            >
              <motion.span
                animate={
                  i === 0 && ringing && !reduce
                    ? { rotate: [0, -12, 12, -9, 9, 0] }
                    : { rotate: 0 }
                }
                transition={
                  i === 0 && ringing
                    ? {
                        duration: 0.7,
                        repeat: Number.POSITIVE_INFINITY,
                        ease: "easeInOut",
                      }
                    : { duration: 0.2 }
                }
              >
                <Icon weight="duotone" className="size-8" aria-hidden />
              </motion.span>
              {i === 0 && (
                <span
                  className={cn(
                    "absolute top-2 right-2 grid size-[18px] place-items-center transition-[opacity,transform] duration-300 ease-(--ease-out-strong)",
                    !ringing && "scale-50 opacity-0",
                  )}
                >
                  {ringing && !reduce && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-(--b-blue)/50" />
                  )}
                  <span className="relative grid size-full place-items-center rounded-full bg-(--b-blue) text-white ring-2 ring-card">
                    <SpeakerHighIcon
                      weight="fill"
                      className="size-2.5"
                      aria-hidden
                    />
                  </span>
                </span>
              )}
              {i === 2 && (
                <span
                  className={cn(
                    "absolute top-2 right-2 size-2.5 rounded-full bg-red-500 ring-2 ring-card transition-opacity duration-300",
                    stage !== 3 && "opacity-0",
                  )}
                />
              )}
            </div>
            <div className="flex flex-col items-center gap-0.5 text-center leading-tight">
              <span className="font-medium text-[12px]">{label}</span>
              <Caption className="text-[11px]">
                <Swap>{sub[stage]}</Swap>
              </Caption>
            </div>
          </li>
        ))}
      </ul>
    </Widget>
  );
}
