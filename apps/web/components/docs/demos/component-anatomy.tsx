"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Slider } from "@/registry/ui/slider";

const LAYERS = [
  {
    name: "ui/topia",
    note: "The paint and the motion: Tailwind, a ring, a soft spring.",
  },
  {
    name: "Base UI parts",
    note: "Slider.Root, Track, Indicator and Thumb. The anatomy you restyle.",
  },
  {
    name: "Base UI behaviour",
    note: "Drag, arrow keys, focus and a data attribute for every state.",
  },
  {
    name: "The DOM",
    note: "A native range input underneath. Nothing to unlearn.",
  },
] as const;

const GAP = 92;
const FLAT = 10;
/** Every layer shares one track line, so one vertical line can pierce them all. */
const TRACK_AT = "58%";
const THUMB = 16;
const along = (share: number) =>
  `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${share})`;

const GRID = {
  backgroundImage:
    "linear-gradient(to right, var(--grid) 1px, transparent 1px), linear-gradient(to bottom, var(--grid) 1px, transparent 1px)",
  backgroundSize: "12px 12px",
} as const;

const tag =
  "rounded-md border border-current/15 bg-background/70 px-1.5 py-0.5 font-mono text-[10px] leading-none text-foreground/80";
const caption = "font-mono text-[9px] text-muted-foreground";

/** Layer 0 is the top of the stack, as in the legend. */
function Layer({
  index,
  spread,
  active,
  className,
  style,
  children,
}: {
  index: number;
  spread: boolean;
  active: number | null;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const depth = LAYERS.length - 1 - index;
  return (
    <div
      className={cn(
        "absolute inset-0 rounded-[22px] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
        active !== null && active !== index && "opacity-40",
        className,
      )}
      style={{
        transform: `translateZ(${depth * (spread ? GAP : FLAT)}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** The part of a layer the track and thumb share: same inset in every layer. */
const Lane = ({
  className,
  solid = false,
  children,
}: {
  className?: string;
  solid?: boolean;
  children: React.ReactNode;
}) => (
  <div
    className={cn("absolute inset-x-7", className)}
    style={{
      top: TRACK_AT,
      ...(solid ? { transformStyle: "preserve-3d" } : null),
    }}
  >
    {children}
  </div>
);

export function ComponentAnatomy() {
  const [value, setValue] = React.useState(64);
  const [spread, setSpread] = React.useState(true);
  const [active, setActive] = React.useState<number | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const share = value / 100;

  React.useEffect(() => {
    if (!dragging) return;
    const stop = () => setDragging(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [dragging]);

  return (
    <div
      className="not-prose my-8 grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_13rem]"
      style={
        {
          "--grid":
            "color-mix(in oklab, oklch(0.62 0.16 285) 38%, transparent)",
        } as React.CSSProperties
      }
    >
      <div
        className="relative mx-auto h-[480px] w-full max-w-[460px] sm:h-[520px]"
        style={{ perspective: "1500px" }}
      >
        <div
          className="-translate-x-1/2 -translate-y-1/2 absolute top-[67%] left-1/2 h-[180px] w-[300px] sm:h-[196px] sm:w-[330px]"
          style={{
            transformStyle: "preserve-3d",
            transform: "rotateX(58deg) rotateZ(-34deg)",
          }}
        >
          {/* 3 · the DOM: a bare grid with a native range input */}
          <Layer
            index={3}
            spread={spread}
            active={active}
            className="border border-[color-mix(in_oklab,oklch(0.62_0.16_285)_45%,transparent)] bg-[color-mix(in_oklab,oklch(0.62_0.16_285)_6%,transparent)]"
            style={GRID}
          >
            <Lane>
              <span
                className="-translate-x-1/2 -translate-y-1/2 absolute size-2.5 rounded-full border border-foreground/50 bg-background"
                style={{ left: along(share) }}
              />
            </Lane>
            <span className={cn(tag, "absolute bottom-3 left-3")}>
              {"<input type="}
              <span className="text-foreground">"range"</span>
              {">"}
            </span>
          </Layer>

          {/* 2 · behaviour: only the states and the keys */}
          <Layer
            index={2}
            spread={spread}
            active={active}
            className="border border-[color-mix(in_oklab,oklch(0.7_0.15_340)_35%,transparent)] bg-[linear-gradient(135deg,color-mix(in_oklab,oklch(0.78_0.12_340)_26%,transparent),color-mix(in_oklab,oklch(0.74_0.12_270)_26%,transparent))]"
          >
            <Lane>
              <span
                className={cn(
                  tag,
                  "-translate-x-1/2 -translate-y-[130%] absolute whitespace-nowrap tabular-nums",
                )}
                style={{ left: along(share) }}
              >
                value="{value}"
              </span>
            </Lane>
            <div className="absolute bottom-4 left-6 grid gap-1.5">
              <span
                className={cn(
                  tag,
                  "w-fit transition-colors duration-200",
                  dragging &&
                    "border-transparent bg-foreground text-background",
                )}
              >
                data-dragging
              </span>
              <span className="flex gap-1.5">
                <span className={tag}>←</span>
                <span className={tag}>→</span>
                <span className={tag}>Home</span>
                <span className={tag}>End</span>
              </span>
            </div>
          </Layer>

          {/* 1 · parts: a dashed wireframe of the same track */}
          <Layer
            index={1}
            spread={spread}
            active={active}
            className="border border-foreground/10 bg-background/85 shadow-[0_20px_40px_-24px_rgb(0_0_0/0.3)]"
          >
            <Lane>
              <span className="-translate-y-1/2 absolute inset-x-[-14px] h-10 rounded-xl border border-foreground/25 border-dashed" />
              <span className="-translate-y-1/2 absolute inset-x-0 h-1.5 rounded-full border border-foreground/30 border-dashed" />
              <span
                className="-translate-y-1/2 absolute left-0 h-1.5 rounded-full border border-foreground/50 border-dashed bg-foreground/10"
                style={{ width: along(share) }}
              />
              <span
                className="-translate-x-1/2 -translate-y-1/2 absolute rounded-full border border-foreground/50 border-dashed bg-foreground/5"
                style={{ left: along(share), width: THUMB, height: THUMB }}
              />
            </Lane>
            <div className="absolute bottom-4 left-6 flex gap-3">
              {["Root", "Track", "Indicator", "Thumb"].map((part) => (
                <span key={part} className={caption}>
                  {part}
                </span>
              ))}
            </div>
          </Layer>

          {/* 0 · the finished component */}
          <Layer
            index={0}
            spread={spread}
            active={active}
            className="border border-foreground/8 bg-background shadow-[0_30px_60px_-24px_rgb(0_0_0/0.35)]"
          >
            <div className="absolute inset-x-7 top-6 flex items-baseline justify-between">
              <span className="font-medium text-[15px] text-foreground">
                Volume
              </span>
              <span className="text-muted-foreground text-sm tabular-nums">
                {value}
              </span>
            </div>
            <Lane className="-translate-y-1/2">
              <div onPointerDownCapture={() => setDragging(true)}>
                <Slider
                  aria-label="Volume"
                  value={value}
                  onValueChange={(next) =>
                    setValue(Array.isArray(next) ? (next[0] ?? 0) : next)
                  }
                />
              </div>
            </Lane>
          </Layer>

          {/* the line through the thumb: one value, four layers */}
          <Lane solid className="pointer-events-none">
            <span
              className="absolute w-0 border-foreground/40 border-l border-dashed transition-[height] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
              style={{
                left: along(share),
                top: 0,
                height: (LAYERS.length - 1) * (spread ? GAP : FLAT),
                transformOrigin: "top",
                transform: "rotateX(90deg)",
              }}
            />
          </Lane>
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
          aria-pressed={!spread}
          className="mt-1 w-fit cursor-pointer rounded-lg px-3 py-1.5 font-mono text-[11px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground"
          onClick={() => setSpread((current) => !current)}
        >
          {spread ? "Stack them" : "Pull them apart"}
        </button>
      </div>
    </div>
  );
}
