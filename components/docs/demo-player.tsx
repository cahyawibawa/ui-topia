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
  /** A key press, on the window or on an element that handles its own keys. */
  key: (key: string, target?: Element) => void;
  /** Type into a field a character at a time, so each one is seen to land. */
  type: (
    field: HTMLInputElement | HTMLTextAreaElement,
    text: string,
  ) => Promise<void>;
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

/** Where each cursor's tip is inside its own box, in px. */
const HOTSPOT = { arrow: [1.2, 1.2], hand: [8.8, 0.7] } as const;

const clickable = (el: Element) => {
  const target = el.closest("button, a, [role=button]");
  return (
    !!target && !target.hasAttribute("disabled") && !target.closest("[inert]")
  );
};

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
  captionAt = "bottom",
  className,
}: {
  children: React.ReactNode;
  script: DemoScript;
  /** The preview this figure is recorded for. */
  slug: string;
  /** Where the subtitle sits, for a demo whose action is at the foot of the stage. */
  captionAt?: "bottom" | "top";
  /** Replaces the figure's own margin, for a demo that sits in a layout of its own. */
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const arrow = useRef<SVGSVGElement>(null);
  const hand = useRef<SVGSVGElement>(null);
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
    /* a demo can be inside a card that is mid-morph, under a scale. Bounding
       boxes include it and the layout sizes do not, so their ratio is the
       scale, and dividing it out gives the sizes the stage really has. It is
       exactly 1 anywhere nothing is scaled. */
    const sx = node.offsetWidth ? rect.width / node.offsetWidth : 1;
    const sy = node.offsetHeight ? rect.height / node.offsetHeight : 1;
    const found = Array.from(node.querySelectorAll("div")).find(
      (el) =>
        !overlay.current?.contains(el) &&
        el.offsetWidth >= node.offsetWidth * 0.95 &&
        getComputedStyle(el).overflow === "hidden",
    );
    const box = (found ?? node).getBoundingClientRect();
    return {
      top: (box.top - rect.top) / sy,
      left: (box.left - rect.left) / sx,
      width: box.width / sx,
      height: box.height / sy,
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
    /* `measure` gives layout sizes, and the cursor works in viewport pixels,
       so a demo pressed to play mid-morph, under a scale, has to be scaled
       back. The inset from the corner is already in viewport pixels. */
    const sx = node.offsetWidth ? rect.width / node.offsetWidth : 1;
    const sy = node.offsetHeight ? rect.height / node.offsetHeight : 1;
    const pos = {
      x: rect.left + (box ? (box.left + box.width) * sx - 70 : rect.width - 70),
      y: rect.top + (box ? (box.top + box.height) * sy - 50 : rect.height - 50),
    };
    let over: Element | null = null;
    let pressed: Element | null = null;

    let kind: keyof typeof HOTSPOT = "arrow";

    const place = () => {
      const r = node.getBoundingClientRect();
      const x = pos.x - r.left;
      const y = pos.y - r.top;
      const [hx, hy] = HOTSPOT[kind];
      if (cursor.current) {
        cursor.current.style.transform = `translate(${x - hx}px, ${y - hy}px)`;
      }
      if (ring.current) {
        // `translate`, not `transform`: the pop-in uses `scale`, which applies
        // after `translate` and before `transform`, so a `transform` offset would
        // be shrunk with it and the ring would land short of the cursor
        ring.current.style.translate = `${x}px ${y}px`;
      }
    };

    // the arrow over bare stage, the pointing hand over anything you can press
    const setKind = (next: keyof typeof HOTSPOT) => {
      if (next === kind) return;
      kind = next;
      if (arrow.current)
        arrow.current.style.opacity = next === "arrow" ? "1" : "0";
      if (hand.current)
        hand.current.style.opacity = next === "hand" ? "1" : "0";
      place();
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
          setKind(clickable(target) ? "hand" : "arrow");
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
      setKind(clickable(pressed) ? "hand" : "arrow");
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
      key: (key, target) => {
        (target ?? window).dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true }),
        );
      },
      type: async (field, text) => {
        const proto =
          field instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype;
        // React tracks the value it last saw, so the native setter is the one
        // that makes its change event fire
        const set = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        for (const char of text) {
          set?.call(field, field.value + char);
          field.dispatchEvent(new Event("input", { bubbles: true }));
          await sleep(95);
        }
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
      setKind("arrow");
      setCaption("");
      run.current = null;
      setPlaying(false);
    }
  };

  return (
    <figure
      className={cn("not-prose relative", className ?? "my-8")}
      data-preview-target={slug}
    >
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
            {/* the macOS arrow: black, edged in white */}
            <svg
              className="drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.35)]"
              height="20"
              ref={arrow}
              viewBox="0 0 14 20"
              width="14"
            >
              <path
                d="M1.2 1.2V16.4L5 12.9L7.7 18.9L10.2 17.8L7.5 11.9H12.6Z"
                fill="#000"
                stroke="#fff"
                strokeLinejoin="round"
                strokeWidth="1.1"
              />
            </svg>
            {/* the pointing hand: a white glove, edged in black */}
            <svg
              className="absolute top-0 left-0 opacity-0 drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.35)]"
              height="22"
              ref={hand}
              viewBox="0 0 22 24"
              width="20"
            >
              <path
                d="M8 2.2C8 1.2 9 .6 9.8 .6S11.5 1.2 11.5 2.2V9C12 8.7 12.6 8.6 13.1 8.7C13.9 8.9 14.4 9.4 14.5 9.9C15.1 9.6 15.7 9.6 16.3 9.8C17.1 10.1 17.5 10.6 17.6 11.2C18.2 11 18.8 11.1 19.3 11.3C20.2 11.7 20.5 12.4 20.5 13.1V17C20.5 19.6 19.2 21.4 18.6 22.4C18.5 22.6 18.3 22.8 18 22.8H10.6C10.3 22.8 10.1 22.6 9.9 22.4C8.5 20.4 5.3 15.8 4.4 14.2C4 13.5 4.2 12.8 4.7 12.5C5.3 12.1 6.1 12.2 6.7 12.9L8 14.4Z"
                fill="#fff"
                stroke="#000"
                strokeLinejoin="round"
                strokeWidth="1.1"
              />
              <path
                d="M11.5 11.4V14.6M14.5 11.4V14.6M17.6 12.2V14.6"
                fill="none"
                stroke="#000"
                strokeLinecap="round"
                strokeWidth="0.9"
              />
            </svg>
          </div>
          <div
            aria-hidden
            className="-mt-3.5 -ml-3.5 absolute top-0 left-0 size-7 scale-50 rounded-full border-2 border-foreground/60 bg-foreground/10 opacity-0 transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[on=true]:scale-100"
            data-demo-cursor
            ref={ring}
          />

          {stage && (
            // film-subtitle style: centred near the foot of the stage, or near its top
            // with `captionAt="top"`, each line
            // its own dark band. The text stays while the line fades out, so it
            // never empties before it has gone.
            <div
              className={cn(
                "pointer-events-none absolute",
                captionAt === "bottom" && "-translate-y-full",
              )}
              style={{
                left: stage.left,
                top:
                  captionAt === "bottom"
                    ? stage.top + stage.height - 22
                    : stage.top + 22,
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
