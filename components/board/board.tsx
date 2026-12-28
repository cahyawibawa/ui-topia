"use client";

import "@/styles/board.css";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import { DateFlip } from "./cards/date";
import { Costs, Money } from "./cards/money";
import { Note } from "./cards/note";
import { Groceries, Pills, Trial } from "./cards/pills";
import { Qr } from "./cards/qr";
import { Rain, Recipe } from "./cards/recipe";
import { Lost, Meeting, Message } from "./cards/social";
import { Water } from "./cards/water";
import { BoardClockProvider, useBoardClock } from "./clock";
import { caveat } from "./fonts";

/**
 * Fourteen small widgets on one board. They arrive one after another, then a
 * single clock changes every card at the same instant and each plays its own
 * motion. Cards read the clock; none of them animates by itself.
 */
export function Board() {
  const grid = useRef<HTMLDivElement>(null);
  const clock = useBoardClock(grid);

  return (
    <main
      className={cn(
        caveat.variable,
        "min-h-svh bg-[#f4f4f5] px-4 py-16 [--b-blue:#3b82f6] [--b-note:#fbe88a] dark:bg-background",
      )}
    >
      <h1 className="sr-only">
        A board of small app widgets that update together
      </h1>
      <BoardClockProvider value={clock}>
        <div
          ref={grid}
          className="mx-auto grid max-w-5xl grid-flow-dense auto-rows-[minmax(12rem,auto)] grid-cols-2 gap-3.5 md:grid-flow-row md:grid-cols-5 md:gap-4"
        >
          <Water index={0} />
          <DateFlip index={1} />
          <Money index={2} />
          <Groceries index={3} />
          <Note index={4} />
          <Pills index={5} />
          <Trial index={6} />
          <Recipe index={7} />
          <Rain index={8} />
          <Qr index={9} />
          <Costs index={10} />
          <Message index={11} />
          <Meeting index={12} />
          <Lost index={13} />
        </div>
      </BoardClockProvider>
    </main>
  );
}
