"use client";

import { animate, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import { useCardStage } from "../clock";
import { Caption, Swap, Widget } from "../widget";

const N = 21;
const SIZE = 88;
/** Room around the code so dots that scatter outward are not cut off. */
const PAD = 16;
const CANVAS = SIZE + PAD * 2;
const CAPTION = [
  "Scan for guest Wi-Fi",
  "Scan for guest Wi-Fi",
  "Scan for guest Wi-Fi",
  "Noor joined",
] as const;

/** A small seeded generator so the code looks the same on every render. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isFinder(x: number, y: number) {
  const near = (v: number) => v < 7;
  const far = (v: number) => v >= N - 7;
  return (near(x) && near(y)) || (far(x) && near(y)) || (near(x) && far(y));
}

function finderOn(x: number, y: number) {
  const local = (v: number) => (v >= N - 7 ? v - (N - 7) : v);
  const lx = local(x);
  const ly = local(y);
  const ring = lx === 0 || lx === 6 || ly === 0 || ly === 6;
  const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
  return ring || core;
}

/** Every dark module of a 21 by 21 code, with the spot it scatters to. */
function buildDots() {
  const rand = mulberry32(7);
  const dots: { x: number; y: number; sx: number; sy: number }[] = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const on = isFinder(x, y) ? finderOn(x, y) : rand() > 0.52;
      if (!on) continue;
      dots.push({
        x,
        y,
        sx: -3 + rand() * (N + 6),
        sy: -3 + rand() * (N + 6),
      });
    }
  }
  return dots;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The guest Wi-Fi code on a canvas: it scatters into blue dots when someone joins, then settles. */
function Code({ scattered }: { scattered: boolean }) {
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const dots = useMemo(buildDots, []);
  const progress = useMotionValue(0);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = CANVAS * dpr;
    el.height = CANVAS * dpr;
    const cell = SIZE / N;

    const draw = (p: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
      ctx.clearRect(-PAD, -PAD, CANVAS, CANVAS);
      const ink = getComputedStyle(el).color;
      const radius = cell * mix(0.5, 0.34, p);
      const paint = (color: string, alpha: number) => {
        if (alpha <= 0) return;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        for (const dot of dots) {
          const x = (mix(dot.x, dot.sx, p) + 0.5) * cell;
          const y = (mix(dot.y, dot.sy, p) + 0.5) * cell;
          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
        ctx.fill();
      };
      paint(ink, 1 - p);
      paint("#3b82f6", p);
      ctx.globalAlpha = 1;
    };

    draw(progress.get());
    return progress.on("change", draw);
  }, [dots, progress]);

  useEffect(() => {
    const target = scattered ? 1 : 0;
    if (reduce) {
      progress.set(target);
      return;
    }
    // Retargets from wherever the dots are now, so a new input never jumps.
    const controls = animate(progress, target, {
      duration: scattered ? 0.9 : 0.7,
      ease: [0.23, 1, 0.32, 1],
    });
    return () => controls.stop();
  }, [scattered, reduce, progress]);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label="Guest Wi-Fi QR code"
      className="text-foreground"
      style={{ width: CANVAS, height: CANVAS }}
    />
  );
}

/** Four corner brackets that frame the code; they turn blue when someone joins. */
function Brackets({ joined }: { joined: boolean }) {
  const corner =
    "absolute size-4 border-2 transition-colors duration-500 motion-reduce:duration-150";
  const tone = joined ? "border-(--b-blue)" : "border-amber-400";
  return (
    <>
      <span
        className={cn(
          corner,
          tone,
          "top-0 left-0 rounded-tl-lg border-r-0 border-b-0",
        )}
      />
      <span
        className={cn(
          corner,
          tone,
          "top-0 right-0 rounded-tr-lg border-b-0 border-l-0",
        )}
      />
      <span
        className={cn(
          corner,
          tone,
          "bottom-0 left-0 rounded-bl-lg border-t-0 border-r-0",
        )}
      />
      <span
        className={cn(
          corner,
          tone,
          "right-0 bottom-0 rounded-br-lg border-t-0 border-l-0",
        )}
      />
    </>
  );
}

export function Qr({ index }: { index: number }) {
  const { stage } = useCardStage(index);

  return (
    <Widget index={index} className="items-center justify-between">
      <div className="-mt-1 relative">
        <Brackets joined={stage === 3} />
        <Code scattered={stage === 3} />
      </div>
      <Caption className="text-center font-medium">
        <Swap>{CAPTION[stage]}</Swap>
      </Caption>
    </Widget>
  );
}
