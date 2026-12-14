/**
 * Roll type, from design.how (https://design.how/vault/roll-type), MIT licensed,
 * Copyright (c) 2026 Arlan Marat. Adapted for ui/topia: see the licence in engine.ts.
 */
"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion, usePause } from "@/registry/hooks/use-pause";
import { RollType } from "./engine";
import { DEFAULT_PHRASES, FONT_VAR, FONT_WEIGHT, type Phrases } from "./params";

export type RollTypeProps = {
  phrases?: Phrases;
  weight?: number;
  speed?: number;
  fontVar?: string;
  className?: string;
};

export default function RollTypeCard({
  phrases = DEFAULT_PHRASES,
  weight = FONT_WEIGHT,
  speed = 1,
  fontVar = FONT_VAR,
  className,
}: RollTypeProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<RollType | null>(null);
  // by value, so an inline `phrases` array doesn't rebuild the engine each render
  const phrasesKey = JSON.stringify(phrases);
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
    const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;visibility:hidden;font-family:var(${fontVar})`;
    probe.textContent = "Ag";
    document.body.appendChild(probe);
    const family = getComputedStyle(probe).fontFamily || "sans-serif";
    probe.remove();

    const build = () => {
      if (cancelled) return;
      const next = new RollType(element, {
        family,
        phrases: JSON.parse(phrasesKey) as Phrases,
        weight,
        speed,
      });
      engine.current = next;
      if (!next.ok) return;
      if (prefersReducedMotion()) next.renderStill();
      else if (running.current) next.start();
    };
    const first = (family.split(",")[0] ?? "").replace(/["']/g, "").trim();
    if (document.fonts?.load)
      document.fonts.load(`${weight} 1em "${first}"`).then(build, build);
    else build();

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
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      window.clearTimeout(timer);
      engine.current?.destroy();
      engine.current = null;
    };
  }, [phrasesKey, weight, speed, fontVar, running]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={`${phrases.length === 1 ? "One phrase" : `${phrases.length} phrases`} taking turns, each word rolling up out of sight as the next phrase rolls in under it: ${phrases.map((p) => p.lines.map((line) => line.join(" ")).join(" ")).join("; ")}.`}
      className={className}
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: phrases[0]?.ground,
      }}
    >
      <canvas
        ref={canvas}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </div>
  );
}
