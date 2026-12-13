"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";

const LAYERS = [
  {
    name: "ui/topia",
    note: "The card: Tailwind, a scale and a fade. Nothing else.",
  },
  {
    name: "Base UI parts",
    note: "Popup, Title, Description, Close. Plain parts you restyle.",
  },
  {
    name: "Base UI behaviour",
    note: "Backdrop, Esc, Tab kept inside, focus in and focus back.",
  },
  {
    name: "Your page",
    note: "The trigger opens it. The page underneath stays as it was.",
  },
] as const;

const GAP = 78;
const LOW = 4;

const GRID = {
  backgroundImage:
    "linear-gradient(to right, var(--grid) 1px, transparent 1px), linear-gradient(to bottom, var(--grid) 1px, transparent 1px)",
  backgroundSize: "12px 12px",
} as const;

const tag =
  "rounded-md border border-current/15 bg-background/70 px-1.5 py-0.5 font-mono text-[10px] leading-none text-foreground/80";
const caption = "font-mono text-[9px] text-muted-foreground";
const dashed = "border border-foreground/35 border-dashed";

/** Layer 0 is the top of the stack, as in the legend. Hidden layers lie flat and clear. */
function Layer({
  index,
  shown,
  active,
  className,
  style,
  onClick,
  decor = false,
  children,
}: {
  index: number;
  shown: boolean;
  active: number | null;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  decor?: boolean;
  children: React.ReactNode;
}) {
  const depth = LAYERS.length - 1 - index;
  return (
    <div
      aria-hidden={decor || !shown ? true : undefined}
      className={cn(
        "absolute inset-0 rounded-[22px] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
        !shown && "pointer-events-none opacity-0",
        shown && active !== null && active !== index && "opacity-40",
        className,
      )}
      inert={!shown}
      onClick={onClick}
      style={{
        transform: `translateZ(${shown ? depth * GAP : LOW + depth}px) scale(${shown ? 1 : 0.96})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function ComponentAnatomy() {
  const [open, setOpen] = React.useState(true);
  const [active, setActive] = React.useState<number | null>(null);
  const [focus, setFocus] = React.useState("none");
  const trigger = React.useRef<HTMLButtonElement>(null);
  const first = React.useRef<HTMLButtonElement>(null);
  const popup = React.useRef<HTMLDivElement>(null);
  const moved = React.useRef(false);

  const change = React.useCallback((next: boolean) => {
    moved.current = true;
    setOpen(next);
  }, []);

  // focus in on open, focus back on close: only after the reader did it
  React.useEffect(() => {
    if (!moved.current) return;
    const target = open ? first.current : trigger.current;
    // wait a frame: the layer that holds the target is still inert until it commits
    const id = requestAnimationFrame(() => target?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      change(false);
      return;
    }
    if (event.key !== "Tab") return;
    const stops = popup.current?.querySelectorAll<HTMLElement>("button");
    if (!stops?.length) return;
    const head = stops[0];
    const tail = stops[stops.length - 1];
    if (event.shiftKey && document.activeElement === head) {
      event.preventDefault();
      tail?.focus();
    } else if (!event.shiftKey && document.activeElement === tail) {
      event.preventDefault();
      head?.focus();
    }
  };

  return (
    <div
      className="not-prose @container my-8"
      style={
        {
          "--grid":
            "color-mix(in oklab, oklch(0.62 0.16 285) 38%, transparent)",
        } as React.CSSProperties
      }
    >
      <div className="grid @xl:grid-cols-[minmax(0,1fr)_13rem] items-center gap-6">
        <div
          className="relative mx-auto @xl:h-[520px] h-[480px] w-full max-w-[460px]"
          style={{ perspective: "1500px" }}
        >
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset misbehaves under transform-style: preserve-3d */}
          <div
            role="group"
            aria-label="Dialog anatomy demo"
            className="-translate-x-1/2 -translate-y-1/2 absolute top-[64%] left-1/2 @xl:h-[196px] h-[180px] @xl:w-[330px] w-[300px]"
            onFocus={(event) =>
              setFocus((event.target as HTMLElement).dataset.focus ?? "none")
            }
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setFocus("none");
              }
            }}
            onKeyDown={onKeyDown}
            style={{
              transformStyle: "preserve-3d",
              transform: "rotateX(58deg) rotateZ(-34deg)",
            }}
          >
            {/* 3 · your page, with the trigger */}
            <Layer
              index={3}
              shown
              active={active}
              className="border border-[color-mix(in_oklab,oklch(0.62_0.16_285)_45%,transparent)] bg-[color-mix(in_oklab,oklch(0.62_0.16_285)_6%,transparent)]"
              style={GRID}
            >
              <div
                className="absolute inset-0 grid content-between p-6"
                inert={open}
              >
                <div className="grid gap-2">
                  <span className="h-2.5 w-28 rounded-full bg-foreground/15" />
                  <span className="h-2 w-44 rounded-full bg-foreground/8" />
                  <span className="h-2 w-36 rounded-full bg-foreground/8" />
                </div>
                <div className="flex items-end justify-between">
                  <span className={cn(tag, "bg-background/80")}>
                    Dialog.Trigger
                  </span>
                  <Button
                    ref={trigger}
                    data-focus="trigger"
                    size="sm"
                    variant="outline"
                    onClick={() => change(true)}
                  >
                    Delete project
                  </Button>
                </div>
              </div>
            </Layer>

            {/* 2 · behaviour: the scrim and what it does */}
            <Layer
              index={2}
              decor
              shown={open}
              active={active}
              onClick={() => change(false)}
              className="border border-[color-mix(in_oklab,oklch(0.7_0.15_340)_35%,transparent)] bg-[linear-gradient(135deg,color-mix(in_oklab,oklch(0.78_0.12_340)_30%,transparent),color-mix(in_oklab,oklch(0.74_0.12_270)_30%,transparent))]"
            >
              <div className="absolute bottom-3 left-4 flex max-w-[calc(100%-2rem)] flex-wrap gap-1.5">
                <span
                  className={cn(
                    tag,
                    "border-transparent bg-foreground text-background",
                  )}
                >
                  data-open
                </span>
                <span className={tag}>Esc</span>
                <span className={tag}>Tab ↻</span>
                <span className={tag}>focus: {focus}</span>
              </div>
              <span data-scrim className={cn(tag, "absolute top-3 right-4")}>
                Dialog.Backdrop
              </span>
            </Layer>

            {/* 1 · parts: the dialog as a wireframe, on the same footprint */}
            <Layer
              index={1}
              decor
              shown={open}
              active={active}
              className="pointer-events-none border border-foreground/10 bg-transparent"
            >
              <div
                className={cn(
                  "absolute inset-x-6 inset-y-5 rounded-2xl bg-background/60",
                  dashed,
                )}
              >
                <span className={cn(caption, "-top-3.5 absolute left-1")}>
                  Popup
                </span>
                <div className="absolute inset-x-4 top-4 grid gap-1.5">
                  <span className="h-3 w-28 rounded-full border border-foreground/30 border-dashed" />
                  <span className={caption}>Title</span>
                </div>
                <div className="absolute top-[3.6rem] left-4 grid gap-1.5">
                  <span className="h-2 w-36 rounded-full border border-foreground/30 border-dashed" />
                  <span className={caption}>Description</span>
                </div>
                <div className="absolute right-4 bottom-4 flex gap-2">
                  <span className="grid justify-items-center gap-1">
                    <span className={cn("h-7 w-16 rounded-lg", dashed)} />
                    <span className={caption}>Close</span>
                  </span>
                  <span className="grid justify-items-center gap-1">
                    <span className={cn("h-7 w-16 rounded-lg", dashed)} />
                    <span className={caption}>yours</span>
                  </span>
                </div>
              </div>
            </Layer>

            {/* 0 · the finished card */}
            <Layer
              index={0}
              shown={open}
              active={active}
              className="pointer-events-none border border-transparent"
            >
              <div
                ref={popup}
                role="dialog"
                aria-label="Delete project"
                className="pointer-events-auto absolute inset-x-6 inset-y-5 rounded-2xl border bg-popover p-4 text-popover-foreground shadow-[0_30px_60px_-24px_rgb(0_0_0/0.4)]"
              >
                <p className="font-medium text-[15px] leading-tight">
                  Delete project?
                </p>
                <p className="mt-1.5 max-w-[9rem] text-muted-foreground text-xs">
                  This can't be undone.
                </p>
                <div className="absolute right-4 bottom-4 flex gap-2">
                  <Button
                    ref={first}
                    data-focus="Dialog.Close"
                    size="sm"
                    variant="outline"
                    onClick={() => change(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    data-focus="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => change(false)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </Layer>
          </div>
        </div>

        <div className="grid gap-1 text-sm">
          {LAYERS.map((layer, index) => (
            <button
              key={layer.name}
              type="button"
              className="grid cursor-pointer gap-0.5 rounded-lg px-3 py-2 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60"
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            >
              <span className="font-medium text-foreground">{layer.name}</span>
              <span className="text-muted-foreground text-xs leading-snug">
                {layer.note}
              </span>
            </button>
          ))}
          <button
            type="button"
            className="mt-1 w-fit cursor-pointer rounded-lg px-3 py-1.5 font-mono text-[11px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground"
            onClick={() => change(!open)}
          >
            {open ? "Close the dialog" : "Open the dialog"}
          </button>
        </div>
      </div>
    </div>
  );
}
