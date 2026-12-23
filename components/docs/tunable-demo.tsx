"use client";

import {
  type DialConfig,
  DialRoot,
  type DialValue,
  useDialKitController,
} from "dialkit";
import "dialkit/styles.css";
import { SlidersHorizontal, X } from "lucide-react";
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
}

const round = (value: number, step: number) => Math.round(value / step) * step;

/**
 * A DialKit panel for a component's tuning: one slider per knob, grouped into
 * folders, plus Randomize and Reset. The values come back in the same flat
 * shape as `defaults`, ready to pass to the component as its `tuning` prop.
 *
 * Docs only. The component never imports DialKit, so installing it does not
 * pull a dev tool into someone's project.
 */
export function useTuning<T extends { [K in keyof T]: number }>(
  name: string,
  id: string,
  defaults: T,
  knobs: { [K in keyof T]: Knob },
): T {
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
  return out as T;
}

/** the corner radius the card keeps through the morph, so it is corrected, not stretched */
const RADIUS = 24;

/** a little over the spring's 0.5s, so the card has stopped before the stage is drawn */
const LAND_MS = 520;

/**
 * The demo as it always was, with a Tune button in its corner. Press it and the
 * demo grows into a large surface, the stage on the left and the tuning panel
 * on the right, because the docs column is too narrow to hold both. Press `Escape`,
 * the close button or the backdrop and it shrinks back to where it was.
 *
 * The card is one shared layout between the two places, so the morph is the
 * card itself travelling. Its contents are a separate copy, faded in once it
 * has landed, since scaling a live stage mid-flight would stretch it.
 *
 * `children` is rendered twice, never at once: the inline copy leaves while the
 * open one is there.
 */
export function TunableDemo({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const id = useId();
  const reduce = useReducedMotion() ?? false;
  const { resolvedTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  /** whether the demo has been open yet, so the first paint is not a fade */
  const [opened, setOpened] = useState(false);
  /** the inline demo's height, held while it is away so the page does not jump */
  const [held, setHeld] = useState<number>();
  const slot = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  /*
   * The stage is drawn only once the card has landed, in either place. It
   * measures itself when it mounts, and mid-morph the card is under a scale, so
   * it would measure the wrong size and keep it. This is a timer rather than a
   * layout callback because a morph that has nowhere to go never calls back.
   */
  const [landed, setLanded] = useState(false);
  const [home, setHome] = useState(true);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) {
      setLanded(false);
      return;
    }
    const timer = setTimeout(() => setLanded(true), reduce ? 0 : LAND_MS);
    return () => clearTimeout(timer);
  }, [open, reduce]);

  useEffect(() => {
    if (open || home) return;
    const timer = setTimeout(() => setHome(true), reduce ? 0 : LAND_MS);
    return () => clearTimeout(timer);
  }, [open, home, reduce]);

  const show = () => {
    setHeld(slot.current?.offsetHeight);
    setOpened(true);
    setOpen(true);
  };
  const hide = useCallback(() => {
    setHome(false);
    setOpen(false);
  }, []);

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

  /* ease-out, no bounce: this is a layout moving, not a thing landing */
  const travel = reduce
    ? { duration: 0 }
    : ({ type: "spring", duration: 0.5, bounce: 0 } as const);
  const fade = (delay: number) =>
    reduce ? { duration: 0 } : { duration: 0.18, delay };

  return (
    <LayoutGroup id={id}>
      <div
        className="not-prose my-8"
        ref={slot}
        style={open ? { height: held } : undefined}
      >
        {!open && (
          <motion.div
            className="relative"
            layoutId={id}
            style={{ borderRadius: RADIUS, minHeight: home ? undefined : held }}
            transition={travel}
          >
            <motion.div
              animate={{ opacity: 1 }}
              initial={opened ? { opacity: 0 } : false}
              key={String(home)}
              transition={fade(0)}
            >
              {home && children}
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
        )}
      </div>

      {mounted &&
        createPortal(
          <AnimatePresence onExitComplete={() => trigger.current?.focus()}>
            {open && (
              <div
                className="fixed inset-0 z-[100] grid place-items-center p-2 sm:p-4"
                key="layer"
              >
                <motion.div
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 bg-black/40"
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                  onClick={hide}
                  transition={{ duration: reduce ? 0 : 0.2 }}
                />
                <motion.div
                  aria-label={`${title}, tuning`}
                  aria-modal="true"
                  className="relative grid h-[min(780px,calc(100dvh-1rem))] w-[min(1200px,100%)] grid-rows-[minmax(0,1fr)_auto] overflow-hidden bg-background shadow-[0_0_0_1px_var(--border),0_24px_64px_-12px_rgb(0_0_0/0.35)] sm:h-[min(780px,calc(100dvh-2rem))] lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-1"
                  layoutId={id}
                  role="dialog"
                  style={{ borderRadius: RADIUS }}
                  transition={travel}
                >
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="relative flex min-h-0 overflow-y-auto p-4 pt-16 lg:p-8"
                    exit={{ opacity: 0, transition: { duration: 0.08 } }}
                    initial={{ opacity: 0 }}
                    transition={fade(0)}
                  >
                    <button
                      aria-label="Close"
                      className="absolute top-3 left-3 z-10 grid size-10 place-items-center rounded-full bg-background text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.08)] outline-none transition-[background-color,scale] duration-150 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]"
                      onClick={hide}
                      ref={close}
                      type="button"
                    >
                      <X className="size-4" />
                    </button>
                    {landed && (
                      <motion.div
                        animate={{ opacity: 1 }}
                        className="m-auto w-full max-w-2xl"
                        initial={{ opacity: 0 }}
                        transition={fade(0)}
                      >
                        {children}
                      </motion.div>
                    )}
                  </motion.div>

                  <motion.aside
                    animate={{ opacity: 1 }}
                    aria-label="Tuning"
                    className="max-h-[38dvh] min-h-0 overflow-y-auto border-t bg-muted/40 p-2 lg:max-h-none lg:border-t-0 lg:border-l"
                    exit={{ opacity: 0, transition: { duration: 0.08 } }}
                    initial={{ opacity: 0 }}
                    transition={fade(0.34)}
                  >
                    <DialRoot
                      defaultOpen
                      mode="inline"
                      productionEnabled
                      theme={resolvedTheme === "dark" ? "dark" : "light"}
                    />
                  </motion.aside>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </LayoutGroup>
  );
}
