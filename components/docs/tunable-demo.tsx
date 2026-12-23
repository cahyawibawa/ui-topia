"use client";

import {
  type DialConfig,
  DialRoot,
  type DialValue,
  useDialKitController,
} from "dialkit";
import "dialkit/styles.css";
import "@/styles/tuning-panel.css";
import { Check, Copy, SlidersHorizontal, X } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import { useTheme } from "next-themes";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

/** One slider: which folder it sits in, and the range it moves over. */
export interface Knob {
  group: string;
  min: number;
  max: number;
  step: number;
  /** a line on what it does, shown when the row is hovered */
  hint?: string;
}

const round = (value: number, step: number) => Math.round(value / step) * step;

/** DialKit labels a control by its key, split on capitals: `throwMs` is "Throw Ms" */
const labelOf = (key: string) =>
  key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

/** the hints keyed by the label DialKit draws, which is what the panel can be asked by */
export function hintsOf(knobs: Record<string, Knob>) {
  const hints: Record<string, string> = {};
  for (const [key, { hint }] of Object.entries(knobs)) {
    if (hint) hints[labelOf(key)] = hint;
  }
  return hints;
}

/**
 * How the surface opens and closes, in seconds. These are tuned from the panel
 * the surface opens, in its Animation folder: change one, close it, and the way
 * back is already the new one.
 */
export interface Morph {
  /** the way out, and the curve both ways share */
  into: number;
  ease: [number, number, number, number];
  /** the way back */
  back: number;
  /** how long the panel waits for the card before it fades in */
  panelDelay: number;
}

export const MORPH_DEFAULTS: Morph = {
  into: 0.38,
  ease: [0.38, 0.35, 0.12, 1],
  back: 0.3,
  panelDelay: 0.16,
};

/** keyed by the label DialKit draws for the Animation folder's sliders */
const MORPH_HINTS = {
  "Close Ms": "How long the surface takes to go back.",
  "Panel Delay Ms": "How long the panel waits for the card before it fades in.",
};

/**
 * A DialKit panel for a component's tuning: one slider per knob, grouped into
 * folders, plus Randomize and Reset, and an Animation folder for how the surface
 * itself opens. `values` come back in the same flat shape as `defaults`, ready
 * to pass to the component as its `tuning` prop; `morph` goes to `TunableDemo`.
 *
 * Docs only. The component never imports DialKit, so installing it does not
 * pull a dev tool into someone's project.
 */
export function useTuning<T extends { [K in keyof T]: number }>(
  name: string,
  id: string,
  defaults: T,
  knobs: { [K in keyof T]: Knob },
): { values: T; morph: Morph; snippet: string } {
  const keys = Object.keys(knobs) as (keyof T & string)[];

  /* built once: DialKit registers a panel by its config, and a new object on
     every render would register it again */
  const [config] = useState<DialConfig>(() => {
    const folders: Record<
      string,
      Record<string, [number, number, number, number]>
    > = {};
    for (const key of keys) {
      const { group, min, max, step } = knobs[key];
      folders[group] ??= {};
      folders[group][key] = [defaults[key], min, max, step];
    }
    return {
      ...folders,
      /* not in Randomize: that is for the component's own feel, and shuffling
         how the surface opens would make it hard to judge */
      /* for whoever is building this, not for a reader of the docs: it is only
         in the panel in development, and the morph runs on MORPH_DEFAULTS
         everywhere else */
      ...(process.env.NODE_ENV === "development"
        ? {
            animation: {
              /* starts shut: the defaults are already set, so it is there to
                 adjust, not to be looked at every time the panel opens */
              _collapsed: true,
              /* named for what it is: DialKit titles the curve's own folder
                 from the key, and a bare "Open" next to a chevron reads as a
                 state */
              openCurve: {
                type: "easing",
                duration: MORPH_DEFAULTS.into,
                ease: MORPH_DEFAULTS.ease,
              },
              closeMs: [MORPH_DEFAULTS.back * 1000, 100, 800, 10],
              panelDelayMs: [MORPH_DEFAULTS.panelDelay * 1000, 0, 400, 10],
            },
          }
        : {}),
      randomize: { type: "action", label: "Randomize" },
      reset: { type: "action", label: "Reset" },
    };
  });

  const controller = useRef<ReturnType<typeof useDialKitController>>(null);
  const dial = useDialKitController(name, config, {
    id,
    onAction(action) {
      const ctl = controller.current;
      if (!ctl) return;
      if (action === "reset") {
        ctl.resetValues();
        return;
      }
      if (action !== "randomize") return;
      for (const key of keys) {
        const { group, min, max, step } = knobs[key];
        const value = round(min + Math.random() * (max - min), step);
        ctl.setValue(`${group}.${key}`, value as DialValue);
      }
    },
  });
  controller.current = dial;

  const values = dial.values as Record<string, Record<string, number>>;
  const out: Record<string, number> = {};
  for (const key of keys) {
    out[key] = values[knobs[key].group]?.[key] ?? defaults[key];
  }

  const animation = (
    dial.values as unknown as {
      animation?: {
        openCurve?: { duration?: number; ease?: number[] };
        closeMs?: number;
        panelDelayMs?: number;
      };
    }
  ).animation;
  const curve = animation?.openCurve;
  const morph: Morph = {
    into: curve?.duration ?? MORPH_DEFAULTS.into,
    ease:
      curve?.ease && curve.ease.length === 4
        ? (curve.ease as Morph["ease"])
        : MORPH_DEFAULTS.ease,
    back:
      animation?.closeMs !== undefined
        ? animation.closeMs / 1000
        : MORPH_DEFAULTS.back,
    panelDelay:
      animation?.panelDelayMs !== undefined
        ? animation.panelDelayMs / 1000
        : MORPH_DEFAULTS.panelDelay,
  };

  /* only what was moved, as the prop to paste: the defaults are already what
     the component does, so listing them would bury the three that matter */
  const now = (key: keyof T & string) => out[key] ?? defaults[key];
  const moved = keys.filter((key) => Math.abs(now(key) - defaults[key]) > 1e-9);
  const snippet = moved.length
    ? `tuning={{ ${moved
        .map((key) => `${key}: ${Number(now(key).toFixed(4))}`)
        .join(", ")} }}`
    : "";

  return { values: out as T, morph, snippet };
}

/**
 * Copies `snippet`, the props that were moved off their defaults, ready to
 * paste. It is the one thing to take away from the panel, so it is the solid
 * button, and it says so when there is nothing to take.
 */
function CopyProps({ snippet }: { snippet: string }) {
  const reduce = useReducedMotion() ?? false;
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const empty = snippet === "";

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
    } catch {
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      className="flex h-9 w-full items-center justify-center gap-2 rounded-[10px] bg-foreground font-medium text-[13px] text-background outline-none transition-[scale,opacity] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
      disabled={empty}
      onClick={copy}
      type="button"
    >
      <span className="relative grid size-4 place-items-center">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            className="grid place-items-center"
            exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
            initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
            key={copied ? "done" : "copy"}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", duration: 0.3, bounce: 0 }
            }
          >
            {copied ? (
              <Check className="size-4" />
            ) : (
              <Copy className="size-4" />
            )}
          </motion.span>
        </AnimatePresence>
      </span>
      <span aria-live="polite">
        {copied ? "Copied" : empty ? "Nothing changed" : "Copy props"}
      </span>
    </button>
  );
}

/**
 * Says what a row does when it is hovered. DialKit has no field for this, so it
 * is read off the row: the label is what it is looked up by, and the pill is
 * drawn here, above the row, in the panel's own scroll space.
 *
 * It waits a beat before the first, so crossing the panel does not flash one
 * on every row, and once one is up the next is instant. It stays out of a drag,
 * and out of touch, which has no hover to answer.
 */
function PanelHints({
  hints,
  children,
}: {
  hints: Record<string, string>;
  children: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  const wrap = useRef<HTMLDivElement>(null);
  const row = useRef<Element | null>(null);
  const timer = useRef(0);
  const warm = useRef(false);
  const pressed = useRef(false);
  const [tip, setTip] = useState<{
    text: string;
    left: number;
    top: number;
    instant: boolean;
  } | null>(null);

  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    row.current = null;
    setTip(null);
  }, []);

  useEffect(() => {
    const release = () => {
      pressed.current = false;
    };
    window.addEventListener("pointerup", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.clearTimeout(timer.current);
    };
  }, []);

  const over = (event: React.PointerEvent) => {
    if (event.pointerType === "touch" || pressed.current) return;
    const next = (event.target as Element).closest(".dialkit-slider");
    if (next === row.current) return;
    const label = next
      ?.querySelector(".dialkit-slider-label-text")
      ?.textContent?.trim();
    const text = label ? hints[label] : undefined;
    if (!next || !text) {
      hide();
      return;
    }

    window.clearTimeout(timer.current);
    row.current = next;
    const show = () => {
      const at = next.getBoundingClientRect();
      const box = wrap.current?.getBoundingClientRect();
      if (!box) return;
      setTip({
        text,
        left: at.left - box.left,
        top: at.top - box.top,
        instant: warm.current,
      });
      warm.current = true;
    };
    if (warm.current) show();
    else timer.current = window.setTimeout(show, 350);
  };

  return (
    <div
      className="tuning-panel relative"
      onPointerDown={() => {
        pressed.current = true;
        hide();
      }}
      onPointerLeave={() => {
        hide();
        warm.current = false;
      }}
      onPointerOver={over}
      ref={wrap}
    >
      {children}
      <AnimatePresence>
        {tip && (
          <div
            className="-translate-y-[calc(100%+6px)] pointer-events-none absolute z-50 w-max max-w-[calc(100%-1rem)]"
            key="tip"
            style={{ left: tip.left, top: tip.top }}
          >
            <motion.div
              animate={{ opacity: 1, scale: 1 }}
              className="origin-bottom-left rounded-lg bg-foreground px-3 py-1.5 text-background text-xs leading-snug shadow-[0_4px_16px_rgb(0_0_0/0.18)]"
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
              initial={{ opacity: 0, scale: 0.97 }}
              key={tip.text}
              role="tooltip"
              transition={{
                duration: reduce || tip.instant ? 0 : 0.125,
                ease: [0.23, 1, 0.32, 1],
              }}
            >
              {tip.text}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** the corner radius the card keeps through the morph, so it is corrected, not stretched */
const RADIUS = 24;

/** a few frames in, once the card is under way, the panel is drawn */
const PANEL_MS = 40;

/**
 * The demo as it always was, with a Tune button in its corner. Press it and the
 * card around the demo grows into a large surface while the demo itself slides
 * across to its left side, at the same size, and the tuning panel arrives
 * beside it. The docs column is too narrow to hold both, so there is no
 * "beside it" in place. `Escape`, the close button or the backdrop sends it all
 * back.
 *
 * Two shared layouts, not one: the card, which grows, and the stage, which only
 * moves. The inline demo is never unmounted, so going back lands on a stage
 * that is already there, and nothing is empty at any point of the trip.
 *
 * `children` is rendered twice, the inline copy staying put and the open copy
 * taking over while the surface is up.
 */
export function TunableDemo({
  title,
  hints = {},
  morph = MORPH_DEFAULTS,
  snippet = "",
  children,
}: {
  title: string;
  /** a line per control, by the label DialKit draws. See `hintsOf`. */
  hints?: Record<string, string>;
  /** how it opens and closes. `useTuning` returns it, tuned from the panel. */
  morph?: Morph;
  /** the props moved off their defaults, for Copy props. `useTuning` returns it. */
  snippet?: string;
  children: ReactNode;
}) {
  const id = useId();
  const stageId = `${id}-stage`;
  const reduce = useReducedMotion() ?? false;
  const { resolvedTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  /** the inline stage's size, so the open one is that size from its first frame */
  const [size, setSize] = useState<{ w: number; h: number }>();
  const stage = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  /* the panel is the heaviest thing to mount, so it comes in a step after the
     card sets off: the first commit is light and the morph answers the press
     instead of waiting on DialKit to draw */
  const [panel, setPanel] = useState(false);

  useEffect(() => {
    if (!open) {
      setPanel(false);
      return;
    }
    const timer = setTimeout(() => setPanel(true), reduce ? 0 : PANEL_MS);
    return () => clearTimeout(timer);
  }, [open, reduce]);

  const show = () => {
    const el = stage.current;
    if (el) setSize({ w: el.offsetWidth, h: el.offsetHeight });
    setOpen(true);
  };
  const hide = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    window.addEventListener("keydown", onKey);
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = scroll;
    };
  }, [open, hide]);

  /* The card crosses most of the screen, so it needs more time than a small
     move would, and a curve that spends it: moving on the first frame, but
     not having covered nearly all of it by the tenth. An ease-out that front
     loads that hard reads as a jump followed by a wait, which is rushed, not
     quick. Going back is shorter than going out, since there the system is
     answering rather than the reader deciding. */
  const into = reduce
    ? { duration: 0 }
    : { duration: morph.into, ease: morph.ease };
  const back = reduce
    ? { duration: 0 }
    : { duration: morph.back, ease: morph.ease };
  /* the card first, then what is on it: the panel waits for the card to be
     most of the way there, so things arrive in order rather than all at once */
  const fade = (delay: number) =>
    reduce ? { duration: 0 } : { duration: 0.2, delay };
  const allHints = { ...MORPH_HINTS, ...hints };

  return (
    <LayoutGroup id={id}>
      <div className="not-prose my-8">
        <motion.div
          className="relative"
          layoutId={id}
          style={{ borderRadius: RADIUS }}
          transition={back}
        >
          <motion.div layoutId={stageId} ref={stage} transition={back}>
            {children}
          </motion.div>
          <button
            aria-label={`Tune ${title}`}
            className="after:-inset-1 absolute top-3 right-3 z-50 grid size-8 place-items-center rounded-full bg-background/50 text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.08)] outline-none backdrop-blur-sm transition-[background-color,scale] duration-150 after:absolute hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]"
            onClick={show}
            ref={trigger}
            type="button"
          >
            <SlidersHorizontal className="size-3.5" />
          </button>
        </motion.div>
      </div>

      {mounted &&
        createPortal(
          <>
            {/* its own presence, so fading the backdrop out never holds the card back */}
            <AnimatePresence>
              {open && (
                <motion.div
                  animate={{ opacity: 1 }}
                  className="fixed inset-0 z-[100] bg-black/40"
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                  key="backdrop"
                  onClick={hide}
                  transition={{ duration: reduce ? 0 : 0.24 }}
                />
              )}
            </AnimatePresence>
            <AnimatePresence onExitComplete={() => trigger.current?.focus()}>
              {open && (
                <div
                  className="pointer-events-none fixed inset-0 z-[100] grid place-items-center p-2 sm:p-4"
                  key="layer"
                >
                  <motion.div
                    aria-label={`${title}, tuning`}
                    aria-modal="true"
                    className="pointer-events-auto relative grid h-[min(780px,calc(100dvh-1rem))] w-[min(1200px,100%)] grid-rows-[minmax(0,1fr)_auto] overflow-hidden bg-background shadow-[0_0_0_1px_var(--border),0_24px_64px_-12px_rgb(0_0_0/0.35)] sm:h-[min(780px,calc(100dvh-2rem))] lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-1"
                    layoutId={id}
                    role="dialog"
                    style={{ borderRadius: RADIUS }}
                    transition={into}
                  >
                    <div className="relative flex min-h-0 overflow-y-auto p-4 pt-16 lg:p-8">
                      <button
                        aria-label="Close"
                        className="absolute top-3 left-3 z-10 grid size-10 place-items-center rounded-full bg-background text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.08)] outline-none transition-[background-color,scale] duration-150 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]"
                        onClick={hide}
                        ref={close}
                        type="button"
                      >
                        <X className="size-4" />
                      </button>
                      <motion.div
                        className="m-auto w-full"
                        layoutId={stageId}
                        style={{ maxWidth: size?.w, height: size?.h }}
                        transition={into}
                      >
                        {children}
                      </motion.div>
                    </div>

                    <motion.aside
                      animate={{ opacity: 1 }}
                      aria-label="Tuning"
                      className="max-h-[38dvh] min-h-0 overflow-y-auto border-t p-3 lg:max-h-none lg:border-t-0 lg:border-l"
                      initial={{ opacity: 0 }}
                      transition={fade(morph.panelDelay)}
                    >
                      {panel && (
                        <>
                          <PanelHints hints={allHints}>
                            <DialRoot
                              defaultOpen
                              mode="inline"
                              productionEnabled
                              theme={
                                resolvedTheme === "dark" ? "dark" : "light"
                              }
                            />
                          </PanelHints>
                          <div className="-mx-3 -mb-3 sticky bottom-0 bg-background px-[23px] pt-2 pb-3">
                            <CopyProps snippet={snippet} />
                          </div>
                        </>
                      )}
                    </motion.aside>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </>,
          document.body,
        )}
    </LayoutGroup>
  );
}
