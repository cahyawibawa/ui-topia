"use client";

import { Play, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/registry/ui/tooltip";

/**
 * What a demo script can do. A script drives the real component the way a hand
 * would: it moves a virtual cursor, and dispatches the same pointer and key
 * events the component already listens for, so nothing in the component knows
 * it is being played. All points are viewport coordinates.
 */
export interface DemoApi {
  /** The element the demo lives in. */
  root: HTMLElement;
  /** The first element inside `root` matching the selector. */
  find: <T extends Element = HTMLElement>(selector: string) => T;
  /** Every element inside `root` matching the selector. */
  findAll: <T extends Element = HTMLElement>(selector: string) => T[];
  /** The caption shown over the stage, or none for an empty string. */
  say: (text: string) => void;
  sleep: (ms: number) => Promise<void>;
  /** The point at a fraction across and down an element. */
  at: (el: Element, fx?: number, fy?: number) => [number, number];
  /** Glide the cursor to a point, hovering whatever it passes over. */
  moveTo: (x: number, y: number, ms: number) => Promise<void>;
  /** Glide the cursor onto an element. */
  hover: (el: Element, ms: number, fx?: number, fy?: number) => Promise<void>;
  /** Press and release where the cursor is, then click the button under it. */
  click: () => Promise<void>;
  /** Hold the pointer down where the cursor is. */
  down: () => void;
  /** Let the pointer go. */
  up: () => void;
  /** Press at a point on an element, pull by an offset, hold, and let go. */
  drag: (
    el: Element,
    from: [number, number],
    by: [number, number],
    hold?: number,
  ) => Promise<void>;
  /** A key press on the window. */
  key: (key: string) => void;
}

export type DemoScript = (d: DemoApi) => Promise<void>;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

const pointerEvent = (type: string, x: number, y: number, down: boolean) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 1,
    pointerType: "mouse",
    isPrimary: true,
    button: 0,
    buttons: down ? 1 : 0,
    clientX: x,
    clientY: y,
  });

const aborted = () => new DOMException("The demo was stopped", "AbortError");

/**
 * A docs figure with a Play button in the corner of the stage. Press it and a
 * script runs the component through its interactions, with a cursor and a short
 * caption for each step, so a reader sees what to do before doing it. Press
 * again to stop. While it plays, the stage ignores the reader's own pointer.
 *
 * The stage is found rather than declared: the first box inside the demo that
 * spans its width and clips its contents. Every component here draws one.
 */
export function DemoPlayer({
  children,
  script,
  slug,
}: {
  children: React.ReactNode;
  script: DemoScript;
  /** The preview this figure is recorded for. */
  slug: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const run = useRef<AbortController | null>(null);
  const [playing, setPlaying] = useState(false);
  const [caption, setCaption] = useState("");
  const [shown, setShown] = useState("");
  const [stage, setStage] = useState<Box | null>(null);

  const measure = useCallback((): Box | null => {
    const node = root.current;
    if (!node) return null;
    const rect = node.getBoundingClientRect();
    const found = Array.from(node.querySelectorAll("div")).find(
      (el) =>
        !overlay.current?.contains(el) &&
        el.offsetWidth >= rect.width * 0.95 &&
        getComputedStyle(el).overflow === "hidden",
    );
    const box = (found ?? node).getBoundingClientRect();
    return {
      top: box.top - rect.top,
      left: box.left - rect.left,
      width: box.width,
      height: box.height,
    };
  }, []);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const update = () => setStage(measure());
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => () => run.current?.abort(), []);

  const play = async () => {
    const node = root.current;
    if (!node) return;
    if (run.current) {
      run.current.abort();
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    run.current = controller;
    setPlaying(true);

    const box = measure();
    const rect = node.getBoundingClientRect();
    const pos = {
      x: rect.left + (box ? box.left + box.width - 70 : rect.width - 70),
      y: rect.top + (box ? box.top + box.height - 50 : rect.height - 50),
    };
    let over: Element | null = null;
    let pressed: Element | null = null;

    const place = () => {
      const r = node.getBoundingClientRect();
      const x = pos.x - r.left;
      const y = pos.y - r.top;
      if (cursor.current) {
        cursor.current.style.transform = `translate(${x - 5}px, ${y - 3}px)`;
      }
      if (ring.current) {
        ring.current.style.transform = `translate(${x}px, ${y}px)`;
      }
    };

    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        if (signal.aborted) return reject(aborted());
        const timer = setTimeout(resolve, ms);
        signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject(aborted());
          },
          { once: true },
        );
      });

    // what a real pointer would hit, minus the overlay this player draws
    const under = () =>
      document
        .elementsFromPoint(pos.x, pos.y)
        .find((el) => node.contains(el) && !overlay.current?.contains(el)) ??
      node;

    const send = (target: Element, type: string, down = false) =>
      target.dispatchEvent(pointerEvent(type, pos.x, pos.y, down));

    const setRing = (on: boolean) => {
      const el = ring.current;
      if (!el) return;
      el.style.opacity = on ? "1" : "0";
      el.dataset.on = on ? "true" : "false";
    };

    const glide = async (x: number, y: number, ms: number) => {
      const from = { ...pos };
      const steps = Math.max(1, Math.round(ms / 16));
      for (let i = 1; i <= steps; i++) {
        if (signal.aborted) throw aborted();
        const t = ease(i / steps);
        pos.x = from.x + (x - from.x) * t;
        pos.y = from.y + (y - from.y) * t;
        place();
        if (pressed) {
          send(pressed, "pointermove", true);
        } else {
          const target = under();
          if (target !== over) {
            if (over) send(over, "pointerout");
            send(target, "pointerover");
            send(target, "pointerenter");
            over = target;
          }
          send(target, "pointermove");
        }
        await sleep(16);
      }
    };

    const down = () => {
      pressed = under();
      setRing(true);
      send(pressed, "pointerdown", true);
    };

    const up = () => {
      setRing(false);
      if (!pressed) return;
      send(pressed, "pointerup");
      pressed = null;
    };

    const api: DemoApi = {
      root: node,
      find: <T extends Element = HTMLElement>(selector: string) => {
        const el = node.querySelector<T>(selector);
        if (!el) throw new Error(`Demo: nothing matches ${selector}`);
        return el;
      },
      findAll: <T extends Element = HTMLElement>(selector: string) =>
        Array.from(node.querySelectorAll<T>(selector)),
      say: (text) => {
        setCaption(text);
        if (text) setShown(text);
      },
      sleep,
      at: (el, fx = 0.5, fy = 0.5) => {
        const r = el.getBoundingClientRect();
        return [r.left + r.width * fx, r.top + r.height * fy];
      },
      moveTo: glide,
      hover: (el, ms, fx = 0.5, fy = 0.5) => {
        const r = el.getBoundingClientRect();
        return glide(r.left + r.width * fx, r.top + r.height * fy, ms);
      },
      click: async () => {
        down();
        await sleep(150);
        const target = pressed;
        up();
        (target?.closest("button") ?? (target as HTMLElement | null))?.click();
      },
      down,
      up,
      drag: async (el, [fx, fy], [dx, dy], hold = 900) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width * fx;
        const y = r.top + r.height * fy;
        await glide(x, y, 700);
        await sleep(180);
        down();
        await sleep(140);
        await glide(x + dx, y + dy, 950);
        await sleep(hold);
        up();
      },
      key: (key) => {
        window.dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true }),
        );
      },
    };

    place();
    if (cursor.current) cursor.current.style.opacity = "1";

    try {
      await script(api);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        console.error(error);
      }
    } finally {
      up();
      if (over) send(over, "pointerout");
      if (cursor.current) cursor.current.style.opacity = "0";
      setCaption("");
      run.current = null;
      setPlaying(false);
    }
  };

  return (
    <figure className="not-prose relative my-8" data-preview-target={slug}>
      <div className="relative" ref={root}>
        {children}

        <div
          className={cn(
            "absolute inset-0 z-40",
            // while it plays the stage is the script's, not the reader's
            playing
              ? "pointer-events-auto cursor-default"
              : "pointer-events-none",
          )}
          ref={overlay}
        >
          <div
            aria-hidden
            className="absolute top-0 left-0 opacity-0 transition-opacity duration-200"
            data-demo-cursor
            ref={cursor}
          >
            <svg
              className="drop-shadow-[0_2px_3px_rgb(0_0_0/0.4)]"
              height="28"
              viewBox="0 0 24 24"
              width="28"
            >
              <path
                d="M5 3l14 8-6 2 4 7-3 1.5-4-7-5 4z"
                fill="#fff"
                stroke="#111"
                strokeLinejoin="round"
                strokeWidth="1.3"
              />
            </svg>
          </div>
          <div
            aria-hidden
            className="-mt-[22px] -ml-[22px] absolute top-0 left-0 size-11 scale-50 rounded-full border-2 border-foreground/60 bg-foreground/10 opacity-0 transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[on=true]:scale-100"
            data-demo-cursor
            ref={ring}
          />

          {stage && (
            // film-subtitle style: centred near the foot of the stage, each line
            // its own dark band. The text stays while the line fades out, so it
            // never empties before it has gone.
            <div
              className="-translate-y-full pointer-events-none absolute"
              style={{
                left: stage.left,
                top: stage.top + stage.height - 22,
                width: stage.width,
              }}
            >
              <p
                aria-live="polite"
                className={cn(
                  "mx-auto w-fit max-w-[78%] text-balance text-center transition-[opacity,translate] duration-200 ease-out",
                  caption
                    ? "translate-y-0 opacity-100"
                    : "translate-y-1 opacity-0",
                )}
                data-demo-caption
              >
                <span className="bg-black/75 box-decoration-clone px-2.5 py-[3px] font-medium text-[15px] text-white leading-[1.75] [text-shadow:0_1px_1px_rgb(0_0_0/0.5)]">
                  — {shown}
                </span>
              </p>
            </div>
          )}
        </div>

        {stage && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  aria-label={playing ? "Stop demo" : "Play demo"}
                  className="after:-inset-1 absolute z-50 grid size-8 place-items-center rounded-full bg-background/50 text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.08)] outline-none backdrop-blur-sm transition-[background-color,scale] duration-150 after:absolute hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]"
                  data-demo-play
                  onClick={play}
                  style={{
                    left: stage.left + stage.width - 32 - 12,
                    top: stage.top + stage.height - 32 - 12,
                  }}
                  type="button"
                />
              }
            >
              {playing ? (
                <Square className="size-3 fill-current" />
              ) : (
                <Play className="size-3.5 translate-x-px fill-current" />
              )}
            </TooltipTrigger>
            <TooltipPopup side="top">
              {playing ? "Stop demo" : "Play demo"}
            </TooltipPopup>
          </Tooltip>
        )}
      </div>
    </figure>
  );
}
