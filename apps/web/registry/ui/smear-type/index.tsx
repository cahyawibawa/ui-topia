/**
 * Smear type, from design.how (https://design.how/vault/smear-type), MIT licensed,
 * Copyright (c) 2026 Arlan Marat. Adapted for ui/topia: see the licence in engine.ts.
 */
"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion, usePause } from "@/registry/hooks/use-pause";
import { type SmearColours, SmearType } from "./engine";
import { DEFAULT_GROUND, DEFAULT_LINES, FONT_VAR, FONT_WEIGHT } from "./params";

export type SmearTypeProps = {
  lines?: readonly [string, string];
  colours?: SmearColours;
  weight?: number;
  speed?: number;
  fontVar?: string;
  className?: string;
};

export default function SmearTypeCard({
  lines = DEFAULT_LINES,
  colours,
  weight = FONT_WEIGHT,
  speed = 1,
  fontVar = FONT_VAR,
  className,
}: SmearTypeProps) {
  const box = useRef<HTMLDivElement>(null);
  // by value, so an inline `lines` tuple or `colours` object doesn't rebuild the engine each render
  const linesKey = lines.join("\n");
  const coloursKey = JSON.stringify(colours ?? {});
  const engine = useRef<SmearType | null>(null);
  const running = usePause(box, (run) =>
    run ? engine.current?.start() : engine.current?.stop(),
  );

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    // a fresh canvas per build: destroy() loses the WebGL context, and a lost
    // context can't be got again from the same element
    const element = document.createElement("canvas");
    element.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(element);
    const lineValues = linesKey.split("\n") as unknown as readonly [
      string,
      string,
    ];
    const colourValues = JSON.parse(coloursKey) as SmearColours;
    let cancelled = false;
    const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;visibility:hidden;font-family:var(${fontVar})`;
    probe.textContent = "Ag";
    document.body.appendChild(probe);
    const family = getComputedStyle(probe).fontFamily || "sans-serif";
    probe.remove();

    const build = () => {
      if (cancelled) return;
      const next = new SmearType(element, {
        family,
        lines: lineValues,
        colours: colourValues,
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
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => engine.current?.resize(), 120);
    });
    observer.observe(host);
    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      engine.current?.destroy();
      engine.current = null;
      element.remove();
    };
  }, [linesKey, coloursKey, weight, speed, fontVar, running]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={`Two lines of heavy capitals, "${lines[0]}" and "${lines[1]}", uncovered by a soft cloud with a glowing edge while pale ribbons churn through the ground and blobs of ink streak across.`}
      className={className}
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: colours?.ground ?? DEFAULT_GROUND,
        userSelect: "none",
      }}
    />
  );
}
