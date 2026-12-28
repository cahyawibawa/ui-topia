"use client";

import {
  createContext,
  type RefObject,
  use,
  useCallback,
  useEffect,
  useState,
} from "react";

/**
 * 0 rest, 1 first change, 2 the note writes and the meeting falls, 3 second
 * change. The board returns to 0 together; each card applies its own offset.
 */
export type Stage = 0 | 1 | 2 | 3;

/** First change lands after the entrance stagger (0.2 to 1.2s) settles. */
const FIRST_DELAY = 1700;
const PERIOD = 6500;
const STEPS: [at: number, stage: Stage][] = [
  [0, 1],
  [700, 2],
  [2000, 3],
  [3300, 0],
];
/** Rolling back takes 1.6s across the board; each card waits its index times this. */
const ROLLBACK_STEP = 110;

interface Clock {
  stage: Stage;
  loop: number;
}

const BoardClock = createContext<Clock>({ stage: 0, loop: 0 });
const BoardClockProvider = BoardClock.Provider;

/** One clock for the whole board, running only while it is on screen and the tab is visible. */
function useBoardClock(target: RefObject<Element | null>): Clock {
  const [clock, setClock] = useState<Clock>({ stage: 0, loop: 0 });

  useEffect(() => {
    const element = target.current;
    if (!element) return;
    let timers: number[] = [];
    let onScreen = false;
    let hidden = document.hidden;

    const clear = () => {
      for (const timer of timers) window.clearTimeout(timer);
      timers = [];
    };
    const after = (ms: number, run: () => void) => {
      timers.push(window.setTimeout(run, ms));
    };
    const cycle = () => {
      for (const [at, stage] of STEPS) {
        after(at, () =>
          setClock((prev) => ({
            stage,
            loop: stage === 1 ? prev.loop + 1 : prev.loop,
          })),
        );
      }
      after(PERIOD, cycle);
    };
    const sync = () => {
      clear();
      if (onScreen && !hidden) after(FIRST_DELAY, cycle);
      else setClock((prev) => ({ ...prev, stage: 0 }));
    };

    const io = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      { threshold: 0.2 },
    );
    io.observe(element);
    const onVisibility = () => {
      hidden = document.hidden;
      sync();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clear();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [target]);

  return clock;
}

/**
 * The stage a card should show. Rolling back is staggered by the card's index
 * so the cards overlap; a card used by hand ignores the clock until the next loop.
 */
function useCardStage(index: number) {
  const { stage, loop } = use(BoardClock);
  const [local, setLocal] = useState<Stage>(0);
  const [manual, setManual] = useState<Stage | null>(null);

  useEffect(() => {
    if (stage !== 0) {
      setLocal(stage);
      return;
    }
    const timer = window.setTimeout(() => setLocal(0), index * ROLLBACK_STEP);
    return () => window.clearTimeout(timer);
  }, [stage, index]);

  useEffect(() => setManual(null), [loop]);

  const toggle = useCallback(
    () => setManual((prev) => (prev === 1 ? 0 : 1)),
    [],
  );
  return { stage: manual ?? local, toggle };
}

export { BoardClockProvider, useBoardClock, useCardStage };
