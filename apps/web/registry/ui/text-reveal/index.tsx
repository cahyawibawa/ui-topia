/**
 * Adapted from the text-reveal lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

"use client";

import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import {
  type AnimationPlaybackControls,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { type Cloud, clear, draw, sample } from "./assemble";
import {
  buildLayout,
  createCalm,
  createPatterns,
  DEFAULT_LINES,
  emptyNodes,
  type Layout,
  type Lines,
  type Nodes,
  type PatternId,
  prepare,
  reset,
} from "./patterns";

/*
 * One piece of copy and eight ways to reveal it. The picker sits under the
 * copy: the chevrons step through the patterns, and the name in the middle
 * plays the current one again.
 *
 * The copy is split once into lines, words and characters, and every pattern
 * is a pure function of one clock that writes styles straight to those nodes.
 * Nothing renders per frame, and React never touches the text a pattern
 * rewrites.
 */

/** the label changing: short, and on a curve that starts fast */
const LABEL = { duration: 0.18, ease: [0.23, 1, 0.32, 1] } as const;

/** hover, press and focus on the picker's buttons */
const PRESS =
  "transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/btn:bg-muted group-hover/btn:text-foreground group-active/btn:scale-[0.96] group-focus-visible/btn:ring-2 group-focus-visible/btn:ring-ring";

export interface TextRevealProps {
  /**
   * The copy, as lines of segments. A segment with `hl` is set darker, as the
   * emphasis a line ends on. Keep each line short enough to sit on one row of
   * the stage.
   */
  lines?: Lines;
  /** The pattern the stage opens on. */
  defaultPattern?: PatternId;
  className?: string;
}

/**
 * The copy, split once into lines, words and characters, with a node for each
 * pattern to write to. Memoised with stable props, so it renders once and
 * React never touches the text a pattern rewrites.
 */
const Copy = memo(function Copy({
  nodes,
  layout,
}: {
  nodes: Nodes;
  layout: Layout;
}) {
  return (
    <div
      aria-hidden="true"
      ref={(el) => {
        nodes.block = el;
      }}
      // kerning and ligatures off, so splitting a word into characters moves
      // nothing: an inline-block ends a shaping run, and a kerned pair across
      // two of them sets differently from the same pair in one
      className="relative flex flex-col items-center gap-[0.14em] font-medium leading-[1.3] tracking-[-0.01em] [font-kerning:none] [font-variant-ligatures:none]"
      style={{ fontSize: "max(0.8rem, 5.4cqw)" }}
    >
      {layout.layout.map((words, l) => (
        <div
          key={words.map((w) => w.text).join(" ")}
          ref={(el) => {
            if (el) nodes.wraps[l] = el;
          }}
          className="relative"
        >
          <div
            ref={(el) => {
              if (el) nodes.lines[l] = el;
            }}
            className="relative whitespace-nowrap"
          >
            {words.map((word, j) => (
              <Fragment key={word.index}>
                {j > 0 && " "}
                <span
                  ref={(el) => {
                    if (el) nodes.words[word.index] = el;
                  }}
                  className={cn(
                    "relative inline-block",
                    word.hl ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span
                    ref={(el) => {
                      if (el) nodes.inks[word.index] = el;
                    }}
                    className="relative inline-block"
                  >
                    {word.letters.map((letter) => (
                      <span
                        key={letter.index}
                        ref={(el) => {
                          if (el) nodes.chars[letter.index] = el;
                        }}
                        className="inline-block"
                      >
                        {letter.ch}
                      </span>
                    ))}
                  </span>
                  <span
                    ref={(el) => {
                      if (el) nodes.bars[word.index] = el;
                    }}
                    className={cn(
                      "-inset-x-[0.05em] pointer-events-none absolute inset-y-[0.1em] hidden rounded-[0.1em]",
                      word.hl ? "bg-foreground" : "bg-foreground/20",
                    )}
                  />
                </span>
              </Fragment>
            ))}
          </div>
          <span
            ref={(el) => {
              if (el) nodes.rects[l] = el;
            }}
            className="pointer-events-none absolute inset-0 hidden origin-left rounded-[0.09em] bg-foreground/10"
          />
        </div>
      ))}
    </div>
  );
});

export default function TextReveal({
  lines = DEFAULT_LINES,
  defaultPattern = "wipe",
  className,
}: TextRevealProps) {
  const reduced = useReducedMotion();

  // Keyed on the copy's content, so a parent passing a fresh array literal on
  // every render does not rebuild the stage and replay the reveal.
  const linesKey = JSON.stringify(lines);
  const model = useMemo(() => {
    const layout = buildLayout(lines);
    return {
      layout,
      patterns: createPatterns(layout),
      calm: createCalm(layout),
      nodes: emptyNodes(),
    };
  }, [linesKey]);
  const { layout, patterns, calm, nodes } = model;

  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      patterns.findIndex((p) => p.id === defaultPattern),
    ),
  );
  // Reduced motion swaps every pattern for the calm one: the lines come up
  // together on opacity alone, and the picker has nothing left to choose.
  const pattern = reduced ? calm : (patterns[index] ?? calm);
  const count = patterns.length;

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const t = useMotionValue(0);
  const current = useRef(pattern);
  const cloud = useRef<Cloud | null>(null);
  const inks = useRef<[string, string]>(["#6b6b6b", "#1a1a1a"]);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const started = useRef(false);
  const mounted = useRef(false);
  const inView = useInView(stage, { once: true, amount: 0.5 });

  /** one frame of the current pattern */
  const paint = useCallback(
    (time: number) => {
      const p = current.current;
      p.paint(time, nodes);
      const ctx = canvas.current?.getContext("2d");
      if (ctx && p.id === "assemble" && cloud.current)
        draw(ctx, cloud.current, time, inks.current);
    },
    [nodes],
  );

  useEffect(() => t.on("change", paint), [t, paint]);

  /** the colours the dots are drawn in: the copy's own, read off its words */
  const readInks = useCallback(() => {
    const colour = (hl: boolean) => {
      const at = layout.words.findIndex((w) => w.hl === hl);
      const el = nodes.words[at];
      return el ? getComputedStyle(el).color : undefined;
    };
    inks.current = [
      colour(false) ?? colour(true) ?? "#6b6b6b",
      colour(true) ?? colour(false) ?? "#1a1a1a",
    ];
  }, [layout, nodes]);

  /**
   * Put the stage into the current pattern from nothing: every style off, the
   * pattern's own setup on, and the dots resampled if it draws them. The rects
   * the dots are read from are only true with every other pattern's styles
   * gone, which is why this resets first.
   */
  const ready = useCallback(() => {
    const p = current.current;
    reset(nodes, layout);
    const ctx = canvas.current?.getContext("2d");
    if (ctx) clear(ctx);
    cloud.current =
      p.id === "assemble" && stage.current
        ? sample(stage.current, nodes.chars, layout)
        : null;
    readInks();
    prepare(p, nodes);
    paint(t.get());
  }, [layout, nodes, paint, readInks, t]);

  const play = useCallback(() => {
    run.current?.stop();
    readInks();
    t.jump(0);
    paint(0);
    run.current = animate(t, current.current.duration, {
      duration: current.current.duration,
      ease: "linear",
    });
  }, [paint, readInks, t]);

  /**
   * Every character's resting advance, in ems, measured once the face is in.
   * In ems so a resize leaves it right, and measured with every style off, so
   * a pattern caught mid-swell cannot be what gets written down.
   */
  useLayoutEffect(() => {
    let live = true;
    const measure = () => {
      if (!nodes.block) return;
      reset(nodes, layout);
      const size = Number.parseFloat(getComputedStyle(nodes.block).fontSize);
      nodes.widths = nodes.chars.map(
        (el) => el.getBoundingClientRect().width / size,
      );
      ready();
    };
    measure();
    document.fonts.ready.then(() => {
      if (live) measure();
    });
    return () => {
      live = false;
    };
  }, [layout, nodes, ready]);

  // a new pattern starts from its own first frame, and plays once the demo is seen
  useLayoutEffect(() => {
    run.current?.stop();
    current.current = pattern;
    t.jump(0);
    ready();
    if (started.current) play();
  }, [pattern, play, ready, t]);

  useEffect(() => {
    if (!inView || started.current) return;
    started.current = true;
    play();
  }, [inView, play]);

  // the canvas is backed at the device's ratio, and a resize resamples the dots
  useEffect(() => {
    const el = stage.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(el.clientWidth * ratio);
      cv.height = Math.round(el.clientHeight * ratio);
      if (current.current.id === "assemble") ready();
      else paint(t.get());
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [paint, ready, t]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      run.current?.stop();
    };
  }, []);

  const step = (by: number) => setIndex((i) => (i + by + count) % count);
  const number = String(index + 1).padStart(2, "0");

  return (
    <div
      ref={stage}
      className={cn(
        "@container relative grid aspect-8/5 min-h-56 w-full select-none place-items-center overflow-hidden rounded-xl bg-card px-6 ring-1 ring-foreground/10 ring-inset",
        className,
      )}
    >
      <Copy nodes={nodes} layout={layout} />
      <canvas
        ref={canvas}
        inert
        className="pointer-events-none absolute inset-0 size-full"
      />
      <p className="sr-only">{layout.copy}</p>
      <output aria-live="polite" className="sr-only">
        {reduced
          ? "Revealed with a fade"
          : `Pattern ${index + 1} of ${count}, ${pattern.id}`}
      </output>

      {/*
       * The picker sits in the stage under the copy: two chevrons and the
       * current pattern between them. The name plays its own pattern again,
       * which the replay mark says. Every button is a 40px target around a
       * smaller visible one, and only the visible layer takes the hover and the
       * press.
       */}
      {/* biome-ignore lint/a11y/useSemanticElements: a group of buttons, not a fieldset */}
      <div
        role="group"
        aria-label="Reveal pattern"
        onKeyDown={(e) => {
          if (reduced) return;
          if (e.key === "ArrowLeft") step(-1);
          else if (e.key === "ArrowRight") step(1);
        }}
        className="absolute inset-x-0 bottom-1 flex items-center justify-center"
      >
        {!reduced && (
          <button
            type="button"
            aria-label="Previous pattern"
            onClick={() => step(-1)}
            className="group/btn flex size-10 cursor-pointer items-center justify-center rounded-full outline-none"
          >
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-muted-foreground",
                PRESS,
              )}
            >
              <ChevronLeft aria-hidden="true" className="size-3.5" />
            </span>
          </button>
        )}
        <button
          type="button"
          aria-label="Replay the reveal"
          onClick={play}
          className="group/btn flex h-10 min-w-28 cursor-pointer items-center justify-center rounded-full outline-none"
        >
          <span
            className={cn(
              "flex h-7 items-center justify-center gap-1.5 rounded-full px-2.5 text-muted-foreground text-xs",
              PRESS,
            )}
          >
            {!reduced && (
              <span className="font-mono text-muted-foreground/70 tabular-nums">
                {number}
              </span>
            )}
            <motion.span
              key={pattern.id}
              initial={
                mounted.current && !reduced
                  ? { opacity: 0, filter: "blur(2px)" }
                  : false
              }
              animate={{ opacity: 1, filter: "blur(0px)" }}
              transition={LABEL}
            >
              {reduced ? "replay" : pattern.id}
            </motion.span>
            <RotateCw aria-hidden="true" className="size-3" />
          </span>
        </button>
        {!reduced && (
          <button
            type="button"
            aria-label="Next pattern"
            onClick={() => step(1)}
            className="group/btn flex size-10 cursor-pointer items-center justify-center rounded-full outline-none"
          >
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-muted-foreground",
                PRESS,
              )}
            >
              <ChevronRight aria-hidden="true" className="size-3.5" />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
