"use client";

import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, type RefObject, useEffect, useRef, useState } from "react";
import { Icons } from "@/registry/components/icons";
import { CRITTERS } from "./critters/critters";
import { youngSerif } from "./fonts";
import { PixelScan } from "./pixel-scan";
import StringButton from "./string-button";
import { WordTiles } from "./word-tiles/word-tiles";
import "@/styles/home.css";

// three.js only ever loads here, after the page is up
const CritterWorld = dynamic(() => import("./critters/critter-world"), {
  ssr: false,
});

const WORDMARK = "ui/topia";
const TAGLINE = ["making", "things", "feel", "alive"];
const swap = { type: "spring", duration: 0.3, bounce: 0 } as const;

export function LandingHero() {
  const router = useRouter();
  const rootRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const [touched, setTouched] = useState<number | null>(null);
  const picked = touched === null ? null : CRITTERS[touched];

  return (
    <main
      className={`${youngSerif.variable} relative isolate flex h-svh min-h-[30rem] touch-none flex-col overflow-hidden`}
      ref={rootRef}
    >
      <header className="relative z-10 flex items-center gap-1.5 px-4 pt-4 sm:px-6">
        <Icons.logo aria-hidden="true" className="size-5 text-foreground" />
        <span className="font-semibold text-foreground text-sm tracking-tight">
          ui/topia
        </span>
      </header>

      <section
        className="relative z-10 flex flex-col gap-5 px-4 pt-[15svh] sm:px-6"
        ref={introRef}
      >
        <WordTiles words={TAGLINE} />
        <p className="max-w-[34ch] text-pretty text-muted-foreground text-sm leading-relaxed">
          A small world of interactions, rebuilt by hand to learn how they feel.
        </p>
        {/* the stage is wider than the button so the string has room to be pulled; the negative left margin puts the button itself on the text's left edge, and the top one takes back the stage's empty room above it */}
        <StringButton
          className="-mt-10 -ml-[104px] h-32 min-h-0 w-80 max-w-none"
          frame={false}
          label="Docs"
          onPress={() => router.push("/docs")}
          width={112}
        />
      </section>

      <Wordmark surface={rootRef} text={WORDMARK} />

      {/* the stage runs from above the screen down to the floor, so the critters fall in from the sky */}
      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-14 z-20">
        <CritterWorld
          canopy={introRef}
          critters={CRITTERS}
          onTouch={setTouched}
          surface={rootRef}
        />
      </div>

      <footer className="relative z-30 mt-auto flex h-14 shrink-0 items-center justify-between gap-4 px-4 text-sm sm:px-6">
        <div className="relative h-6 min-w-0 flex-1 overflow-hidden">
          <AnimatePresence initial={false} mode="popLayout">
            {picked ? (
              <motion.div
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                className="absolute inset-y-0 left-0 flex items-center"
                exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                key={picked.label}
                transition={swap}
              >
                <Link
                  className="group inline-flex items-center gap-1.5 whitespace-nowrap"
                  href={picked.href}
                >
                  <span className="text-muted-foreground">↳</span>
                  <span className="underline decoration-border underline-offset-4 transition-[text-decoration-color] group-hover:decoration-current">
                    {picked.label}
                  </span>
                  <ArrowUpRightIcon
                    className="group-hover:-translate-y-0.5 size-3.5 text-muted-foreground transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                    weight="bold"
                  />
                </Link>
              </motion.div>
            ) : (
              <motion.span
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                className="absolute inset-y-0 left-0 flex items-center whitespace-nowrap text-muted-foreground"
                exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                key="hint"
                transition={swap}
              >
                pick one up, or throw it
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </footer>

      {/* the same places, for keyboards and screen readers; focus names the critter in the caption */}
      <nav aria-label="Components" className="sr-only">
        <ul>
          {CRITTERS.map((c, i) => (
            <li key={c.href}>
              <Link href={c.href} onFocus={() => setTouched(i)}>
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}

/** The giant name along the floor, fitted to the page width. A shader assembles it out of tiny blocks; without WebGL its glyphs simply rise in. */
function Wordmark({
  text,
  surface,
}: {
  text: string;
  surface: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // pending: glyphs held back while the shader loads; on: the shader draws them; off: the CSS rise does
  const [scan, setScan] = useState<"pending" | "on" | "off">("pending");

  useEffect(() => {
    const word = ref.current;
    const canvas = canvasRef.current;
    const host = surface.current;
    if (!word || !canvas || !host) return;
    let engine: PixelScan | null = null;
    let alive = true;

    const fit = () => {
      word.style.fontSize = "100px";
      const natural = word.scrollWidth;
      if (natural > 0)
        word.style.fontSize = `${Math.max(48, (100 * host.clientWidth * 0.965) / natural)}px`;
      engine?.layout();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(host);

    // the scan waits for the real face, since it rasterises what the page laid out
    const fallback = window.setTimeout(() => setScan("off"), 1800);
    const begin = () => {
      if (!alive) return;
      fit();
      const still = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      engine = new PixelScan(word, canvas, host, still, () => {
        engine?.destroy();
        engine = null;
        setScan("off");
      });
      window.clearTimeout(fallback);
      if (!engine.ok) {
        engine = null;
        setScan("off");
        return;
      }
      setScan("on");
      sync();
    };
    (document.fonts?.ready ?? Promise.resolve()).then(begin, begin);

    // run only on screen with the tab visible
    let onScreen = false;
    const sync = () => {
      if (onScreen && !document.hidden) engine?.start();
      else engine?.stop();
    };
    const io = new IntersectionObserver(([en]) => {
      onScreen = en?.isIntersecting ?? false;
      sync();
    });
    io.observe(word);
    document.addEventListener("visibilitychange", sync);
    // the ink is the theme's foreground: redraw when it flips
    const mo = new MutationObserver(() => engine?.layout());
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    return () => {
      alive = false;
      window.clearTimeout(fallback);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", sync);
      engine?.destroy();
    };
  }, [surface]);

  return (
    <>
      <div
        aria-label={text}
        className="wordmark font-(family-name:--font-young-serif) pointer-events-none absolute bottom-14 left-1/2 z-10 w-max select-none whitespace-nowrap text-foreground"
        data-scan={scan}
        ref={ref}
        role="img"
      >
        {Array.from(text).map((ch, i) => (
          <Fragment key={i}>
            <span
              aria-hidden="true"
              className="wordmark-glyph"
              data-glyph
              style={{ "--i": i } as React.CSSProperties}
            >
              {ch}
            </span>
            {/* phones stack it, ui/ over topia, so the name can fill the width */}
            {ch === "/" && <br className="sm:hidden" />}
          </Fragment>
        ))}
      </div>
      <canvas
        className="pointer-events-none absolute z-10 block"
        ref={canvasRef}
      />
    </>
  );
}
