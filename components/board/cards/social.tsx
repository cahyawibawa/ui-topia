"use client";

import {
  BackpackIcon,
  HeadphonesIcon,
  KeyIcon,
  SpeakerHighIcon,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/registry/ui/avatar";
import { Button } from "@/registry/ui/button";
import { useCardStage } from "../clock";
import { Caption, Cross, Headline, Swap, Widget } from "../widget";

/** A message from Mum: `Yes` answers it by hand, and her reply lands on the second change. */
export function Message({ index }: { index: number }) {
  const { stage, toggle } = useCardStage(index);
  const view = stage === 0 ? "ask" : stage === 3 ? "reply" : "yes";

  return (
    <Widget index={index} className="justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <Avatar className="size-7">
          <AvatarFallback className="text-[10px]">M</AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
            Mum 10:02
            <span
              className={cn(
                "size-1.5 rounded-full bg-(--b-blue) transition-opacity duration-300",
                stage > 0 && "opacity-0",
              )}
            />
          </div>
          <p className="font-medium text-[13px] leading-tight">
            Dinner with us on Sunday?
          </p>
        </div>
      </div>
      <Cross id={view} className="min-h-8">
        {view === "ask" && (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              className="flex-1 rounded-full"
              onClick={toggle}
            >
              No
            </Button>
            <Button size="sm" className="flex-1 rounded-full" onClick={toggle}>
              Yes
            </Button>
          </div>
        )}
        {view === "yes" && (
          <Button size="sm" className="w-full rounded-full" onClick={toggle}>
            Yes, see you!
          </Button>
        )}
        {view === "reply" && (
          <p className="w-fit rounded-2xl rounded-bl-sm bg-muted px-3 py-1.5 text-[12px]">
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
  { left: 6, width: 18, color: "bg-neutral-900 dark:bg-neutral-200" },
  { left: 40, width: 22, color: "bg-amber-400" },
  { left: 72, width: 14, color: "bg-emerald-500" },
];

/** A countdown to the next meeting, with the day laid out below and a line that crosses it. */
export function Meeting({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="col-span-2 justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Headline>
            <Swap>{MEETING[stage]}</Swap>
          </Headline>
          <Caption>
            <Swap>{MEETING_SUB[stage]}</Swap>
          </Caption>
        </div>
        <Caption className="flex items-center gap-1.5">
          <Avatar className="size-4">
            <AvatarFallback className="text-[8px]">A</AvatarFallback>
          </Avatar>
          Lunch with Ava 12:30
        </Caption>
      </div>
      <div aria-hidden className="flex flex-col gap-1">
        <div className="relative h-7 overflow-hidden rounded-lg bg-muted/70">
          {BLOCKS.map(({ left, width, color }) => (
            <span
              key={left}
              className={cn("absolute inset-y-1.5 rounded-sm", color)}
              style={{ left: `${left}%`, width: `${width}%` }}
            />
          ))}
          <div
            className="absolute inset-0 transition-transform duration-700 ease-(--ease-out-strong) motion-reduce:duration-150"
            style={{ transform: `translateX(${NOW[stage]}%)` }}
          >
            <span className="absolute inset-y-0 left-0 w-0.5 rounded-full bg-red-500" />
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
    sub: ["Kitchen", "Ringing", "Ringing", "Found"] as const,
  },
  {
    label: "Backpack",
    Icon: BackpackIcon,
    sub: ["In the car", "In the car", "In the car", "In the car"] as const,
  },
  {
    label: "Headphones",
    Icon: HeadphonesIcon,
    sub: ["Home", "Home", "Home", "Left at work"] as const,
  },
];

/** Where the keys, bag and headphones are. The keys wobble while they ring. */
export function Lost({ index }: { index: number }) {
  const { stage } = useCardStage(index);
  const reduce = useReducedMotion();
  const ringing = stage === 1 || stage === 2;

  return (
    <Widget index={index} className="col-span-2 justify-between">
      <div className="font-semibold text-sm leading-none">Your things</div>
      <ul className="grid grid-cols-3 gap-2">
        {THINGS.map(({ label, Icon, sub }, i) => (
          <li key={label} className="flex flex-col items-center gap-1.5">
            <div className="relative grid h-14 w-full place-items-center rounded-xl bg-muted/70">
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
                <Icon weight="duotone" className="size-7" aria-hidden />
              </motion.span>
              {i === 0 && (
                <span
                  className={cn(
                    "absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-(--b-blue) text-white transition-[opacity,transform] duration-300 ease-(--ease-out-strong)",
                    !ringing && "scale-75 opacity-0",
                  )}
                >
                  <SpeakerHighIcon
                    weight="fill"
                    className="size-2.5"
                    aria-hidden
                  />
                </span>
              )}
              {i === 2 && (
                <span
                  className={cn(
                    "absolute top-1.5 right-1.5 size-2 rounded-full bg-red-500 transition-opacity duration-300",
                    stage !== 3 && "opacity-0",
                  )}
                />
              )}
            </div>
            <div className="flex flex-col items-center text-center leading-tight">
              <span className="font-medium text-[11px]">{label}</span>
              <Caption className="text-[10px]">
                <Swap>{sub[stage]}</Swap>
              </Caption>
            </div>
          </li>
        ))}
      </ul>
    </Widget>
  );
}
