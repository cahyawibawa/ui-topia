/**
 * Shutter type, from design.how (https://design.how/vault/shutter-type), MIT licensed,
 * Copyright (c) 2026 Arlan Marat. Adapted for ui/topia: see the licence in engine.ts.
 */
"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion, usePause } from "@/registry/hooks/use-pause";
import { ShutterType } from "./engine";
import { FONT_VAR, FONT_WEIGHT, PAPER, SKY } from "./params";

export type ShutterTypeProps = {
  paper?: string;
  sky?: string;
  className?: string;
};

export default function ShutterTypeCard({
  paper = PAPER,
  sky = SKY,
  className,
}: ShutterTypeProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ShutterType | null>(null);
  const running = usePause(box, (run) => {
    if (run) return engine.current?.start();
    engine.current?.stop();
    // reduced motion switched on after mount: leave the still, not a frozen mid-frame
    if (prefersReducedMotion()) engine.current?.renderStill();
  });

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      const probe = document.createElement("span");
      probe.style.cssText = `position:absolute;visibility:hidden;font-family:var(${FONT_VAR})`;
      probe.textContent = "Ag";
      document.body.appendChild(probe);
      const family = getComputedStyle(probe).fontFamily || "sans-serif";
      probe.remove();

      const next = new ShutterType(element, family, paper, sky);
      engine.current = next;
      if (!next.ok) return;
      if (prefersReducedMotion()) next.renderStill();
      else if (running.current) next.start();
      const first = (family.split(",")[0] ?? "").replace(/["']/g, "").trim();
      document.fonts?.load(`${FONT_WEIGHT} 1em "${first}"`).then(
        () => {
          if (!cancelled) engine.current?.refreshFont();
        },
        () => {},
      );
    });

    // the box itself, not the window: a container can resize on its own
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => engine.current?.resize(), 120);
    };
    const observer = new ResizeObserver(onResize);
    if (box.current) observer.observe(box.current);
    // browser zoom and moving between screens change the pixel ratio with no box resize
    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      window.clearTimeout(timer);
      engine.current?.destroy();
      engine.current = null;
    };
  }, [paper, sky, running]);

  return (
    <div
      ref={box}
      role="img"
      aria-label="Sky blue type on warm paper, seen through a rolling shutter. The words 'Design is thinking' shake into place, each word cut into horizontal bands that lag behind it, then the colours invert to paper type on sky blue, the line swells slightly and lifts off the top. A tall stack of 'made visual' takes its place, scrolling up one row at a time; with each scroll the letters tear into sliding bands and knit back together, and the ground swaps back to sky blue for the last beats."
      className={className}
      style={{ width: "100%", height: "100%", backgroundColor: paper }}
    >
      <canvas
        ref={canvas}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </div>
  );
}
