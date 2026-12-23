/**
 * Adapted from the photo-stack lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  motionValue,
  type Transition,
  useReducedMotion,
  type ValueAnimationTransition,
} from "motion/react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { DEFAULT_ASPECT, PHOTOS, type Photo } from "./photos";
import {
  captionTop,
  carouselPose,
  type PhotoStackTuning,
  type Pose,
  resist,
  type Size,
  sizes,
  stackPose,
  TUNING_DEFAULTS,
} from "./stack";

export { type PhotoStackTuning, TUNING_DEFAULTS };

/*
 * A pile of photos. Drag the front one off either side and it goes to the back
 * while the next comes forward. Press any photo, the front or a sliver of one
 * behind it, and it opens with the rest beside it as a carousel.
 *
 * Every card is always mounted and is only ever moved: the pile and the
 * carousel are two sets of poses for the same elements, so opening a photo is
 * that card travelling from where it was, never a copy growing out of it. Each
 * card's x, y, rotation, box and opacity are motion values written
 * imperatively, so a drag and a spring write the same values and nothing
 * renders per frame.
 */

/*
 * The springs, the throw's length, the fan and the drag thresholds are
 * `PhotoStackTuning`, with their defaults in `stack.ts`. Reading them through a
 * ref means a change lands on the next move rather than restarting this one.
 */

/** reduced motion: the same moves, but short, damped and without a spring */
const GENTLE: Transition = { duration: 0.18, ease: [0.23, 1, 0.32, 1] };

/**
 * A card thrown off the pile leaves on an ease-out rather than a spring: it is
 * already moving, and what it has to do is get clear of the pile before it
 * gives up its place in front.
 */
const THROW_EASE = [0.23, 1, 0.32, 1] as const;

/**
 * The swap comes before the throw ends, at this share of it. The ease-out has
 * covered nearly all of its distance by then, and waiting for the tail left the
 * card sitting still at the side for about 100ms before it went behind.
 */
const SWAP_SHARE = 0.6;

/**
 * How far from the pile's centre a card's own centre has to be, in card
 * widths, before it can go behind without the swap showing. At 0.85 only the
 * edge nearest the pile still overlaps it.
 */
const CLEAR = 0.85;

/** pixels of travel before a press becomes a drag */
const SLOP = 6;

/** a flick only counts if the last move was this recent, in ms */
const FLICK_WINDOW = 100;

const SHADOW =
  "0 1px 1px rgba(0,0,0,.06), 0 4px 10px -2px rgba(0,0,0,.10), 0 18px 32px -14px rgba(0,0,0,.22)";

const CONTROL = cn(
  "inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-background text-muted-foreground shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.06)] transition-[background-color,color,scale] duration-150 ease-out dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]",
  "active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 hover:bg-muted hover:text-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
);

interface Values {
  x: MotionValue<number>;
  y: MotionValue<number>;
  rotate: MotionValue<number>;
  width: MotionValue<number>;
  height: MotionValue<number>;
  opacity: MotionValue<number>;
}

interface Gesture {
  id: number;
  /** the pointer that started it, so a second finger cannot end it */
  pointerId: number;
  mode: "stack" | "carousel";
  startX: number;
  startY: number;
  dx: number;
  live: boolean;
  /** the last two samples, for the release velocity */
  lastX: number;
  lastT: number;
  velocity: number;
}

/** the pile with `id` taken out of it and put at the back */
const toBack = (order: readonly number[], id: number) => [
  ...order.filter((entry) => entry !== id),
  id,
];

/** the pile turned round, cyclically, so `id` is on top */
const toFront = (order: readonly number[], id: number) => {
  const at = order.indexOf(id);
  return at < 0 ? [...order] : [...order.slice(at), ...order.slice(0, at)];
};

/** hand focus to the card that has just come to the front */
const focusNext = (node: HTMLButtonElement | null | undefined) =>
  requestAnimationFrame(() => node?.focus({ preventScroll: true }));

/** only a keyboard press should move focus, so a click leaves it alone */
const byKeyboard = () =>
  document.activeElement?.matches(":focus-visible") ?? false;

/** keys the page owns when the focus is in a field */
const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.matches("input, textarea, select, [contenteditable]"));

export interface PhotoStackProps {
  /** the pile, front first. Defaults to six pictures hosted on the UI/TOPIA site. */
  photos?: readonly Photo[];
  /** width over height of every photo in `photos` */
  aspect?: number;
  /** the line under the stage. `false` hides it. */
  hint?: string | false;
  /** classes for the outer wrapper, which holds the stage and its hint */
  className?: string;
  /** springs, throw length, fan and drag thresholds. Anything left out keeps its default. */
  tuning?: Partial<PhotoStackTuning>;
}

export default function PhotoStack({
  photos = PHOTOS,
  aspect = DEFAULT_ASPECT,
  hint = "Drag the top photo aside, or use the arrow keys, to send it to the back. Click any photo to open it.",
  className,
  tuning,
}: PhotoStackProps) {
  /* a different set of photos is a different pile, and every card's state
     belongs to the old one. Compared by contents, so an inline array literal
     does not reset the pile on every render */
  const identity = JSON.stringify(photos.map((photo) => photo.id));
  return (
    <PhotoStackInner
      key={identity}
      photos={photos}
      aspect={Number.isFinite(aspect) && aspect > 0 ? aspect : DEFAULT_ASPECT}
      hint={hint}
      className={className}
      tuning={withDefaults(tuning)}
    />
  );
}

/**
 * `Partial` lets a key be present and `undefined`, or not a number, and spread
 * over its default that would break the poses, so each is taken only if it is a
 * finite number.
 */
function withDefaults(tuning?: Partial<PhotoStackTuning>): PhotoStackTuning {
  const merged = { ...TUNING_DEFAULTS };
  for (const key of Object.keys(merged) as (keyof PhotoStackTuning)[]) {
    const value = tuning?.[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      merged[key] = value;
    }
  }
  return merged;
}

function PhotoStackInner({
  photos,
  aspect,
  hint,
  className,
  tuning,
}: Required<Pick<PhotoStackProps, "photos" | "aspect" | "hint">> &
  Pick<PhotoStackProps, "className"> & { tuning: PhotoStackTuning }) {
  const count = photos.length;
  const reduce = useReducedMotion() ?? false;
  const uid = useId();
  const howId = `${uid}-how`;
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closeRef = useRef<HTMLButtonElement>(null);

  const [values] = useState<Values[]>(() =>
    photos.map(() => ({
      x: motionValue(0),
      y: motionValue(0),
      rotate: motionValue(0),
      width: motionValue(0),
      height: motionValue(0),
      opacity: motionValue(0),
    })),
  );

  const [order, setOrder] = useState<number[]>(() => photos.map((_, i) => i));
  const [open, setOpen] = useState<number | null>(null);
  /** the card being thrown off the pile, held in front until it is clear */
  const [leaving, setLeaving] = useState<number | null>(null);
  const [spread, setSpread] = useState(false);
  const [stage, setStage] = useState<{ w: number; h: number } | null>(null);

  const orderRef = useRef(order);
  const openRef = useRef(open);
  const leavingRef = useRef(leaving);
  const spreadRef = useRef(spread);
  const sizeRef = useRef<Size | null>(null);
  const tuneRef = useRef(tuning);
  const gestureRef = useRef<Gesture | null>(null);
  const draggedRef = useRef(false);
  const placedRef = useRef<{ size: Size; open: number | null } | null>(null);
  const leaveFrame = useRef(0);
  const swapTimer = useRef(0);

  /* memoised, so a parent re-render is not a new size and cannot interrupt
     a drag with a settle */
  const size = useMemo(
    () => (stage ? sizes(stage.w, stage.h, aspect) : null),
    [stage, aspect],
  );

  useEffect(() => {
    orderRef.current = order;
    openRef.current = open;
    leavingRef.current = leaving;
    spreadRef.current = spread;
    sizeRef.current = size;
    tuneRef.current = tuning;
  });

  useEffect(
    () => () => {
      cancelAnimationFrame(leaveFrame.current);
      window.clearTimeout(swapTimer.current);
    },
    [],
  );

  /** the transition a change of state takes, softer when it is a long trip */
  const move = useCallback(
    (travel: boolean): Transition => {
      if (reduce) return GENTLE;
      const t = tuneRef.current;
      return travel
        ? {
            type: "spring",
            stiffness: t.travelStiffness,
            damping: t.travelDamping,
          }
        : {
            type: "spring",
            stiffness: t.settleStiffness,
            damping: t.settleDamping,
          };
    },
    [reduce],
  );

  const poseOf = useCallback(
    (
      i: number,
      s: Size,
      o: readonly number[],
      opened: number | null,
      fan: boolean,
    ): Pose =>
      opened === null
        ? stackPose(o.indexOf(i), s, fan, tuneRef.current.fan)
        : carouselPose(i - opened, s, 0),
    [],
  );

  /** write a pose to a card, animated or set */
  const send = useCallback(
    (i: number, pose: Pose, transition: Transition | null) => {
      const v = values[i];
      if (!v) return;
      const targets: [MotionValue<number>, number][] = [
        [v.x, pose.cx - pose.width / 2],
        [v.y, pose.cy - pose.height / 2],
        [v.rotate, pose.rotate],
        [v.width, pose.width],
        [v.height, pose.height],
        [v.opacity, pose.opacity],
      ];
      for (const [value, target] of targets) {
        if (transition === null) {
          value.jump(target);
        } else {
          animate(value, target, transition as ValueAnimationTransition);
        }
      }
    },
    [values],
  );

  /*
   * Every state change lands here. A new size is set rather than animated,
   * since a corrected measurement is not a gesture, and a change of open state
   * takes the softer spring.
   */
  useEffect(() => {
    if (!size) return;
    const last = placedRef.current;
    const resized =
      !last || last.size.bigW !== size.bigW || last.size.bigH !== size.bigH;
    const transition = resized ? null : move(last.open !== open);
    placedRef.current = { size, open };
    for (let i = 0; i < count; i++) {
      if (i === leaving) continue;
      send(i, poseOf(i, size, order, open, spread), transition);
    }
  }, [size, order, open, spread, leaving, count, move, poseOf, send]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setStage((prev) =>
        prev && prev.w === width && prev.h === height
          ? prev
          : { w: width, h: height },
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /*
   * Throwing the front card: it carries on out to the side it was pulled
   * toward while the pile moves up behind it, and only once it is clear does it
   * give up its place in front. `zIndex` is discrete, so the swap is hidden by
   * where it happens: out at the side, the only part of it still over the pile
   * is the part that goes behind the new front card, which is what tucking a
   * photo under a stack looks like.
   */
  const throwBack = useCallback(
    (dir: 1 | -1) => {
      const s = sizeRef.current;
      const id = orderRef.current[0];
      /* one throw at a time: a second would overwrite the first in flight */
      if (!s || id === undefined || count < 2 || leavingRef.current !== null) {
        return;
      }
      const next = orderRef.current[1];
      const keyboard = byKeyboard();
      setOrder(toBack(orderRef.current, id));

      /*
       * Where the card is now, as its centre's distance from the pile's. A
       * card already dragged clear goes straight to the back from where it was
       * let go. Sending it to a fixed point first pulled a card dropped past
       * that point back toward the pile before it went behind, which read as
       * two moves in a row.
       */
      const v = values[id];
      if (!v) return;
      const at = v.x.get() + v.width.get() / 2;
      const clear = s.cardW * CLEAR;
      if (reduce || at * dir >= clear) {
        if (keyboard && next !== undefined) focusNext(cardRefs.current[next]);
        return;
      }

      /* not clear yet, so it carries on outward to the clear point, never
         back, and only then gives up its place in front */
      setLeaving(id);
      const base = stackPose(0, s, false);
      const throwMs = tuneRef.current.throwMs;
      send(
        id,
        {
          ...base,
          cx: dir * clear,
          cy: v.y.get() + v.height.get() / 2,
          rotate: dir * Math.max(12, Math.abs(v.rotate.get())),
        },
        { duration: throwMs / 1000, ease: [...THROW_EASE] },
      );
      window.clearTimeout(swapTimer.current);
      swapTimer.current = window.setTimeout(() => {
        if (leavingRef.current === id) setLeaving(null);
      }, throwMs * SWAP_SHARE);
      if (keyboard && next !== undefined) focusNext(cardRefs.current[next]);
    },
    [count, reduce, send, values],
  );

  const openPhoto = useCallback((i: number) => {
    setSpread(false);
    setOpen(i);
  }, []);

  const close = useCallback(() => {
    const opened = openRef.current;
    if (opened === null) return;
    const keyboard = byKeyboard();
    setOrder(toFront(orderRef.current, opened));
    setOpen(null);
    if (keyboard) {
      requestAnimationFrame(() =>
        cardRefs.current[opened]?.focus({ preventScroll: true }),
      );
    }
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      const opened = openRef.current;
      if (opened === null) return;
      setOpen(Math.min(count - 1, Math.max(0, opened + dir)));
    },
    [count],
  );

  /* focus lands on the close control when a photo opens from the keyboard */
  const openedByKey = useRef(false);
  useEffect(() => {
    if (open !== null && openedByKey.current) {
      openedByKey.current = false;
      closeRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  /* a modal closes on Escape, and the arrows walk it. Left alone while the
     focus is in a field or a modifier is held, since those keys are the page's */
  useEffect(() => {
    if (open === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditable(event.target)
      ) {
        return;
      }
      if (event.key === "Escape") close();
      else if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "ArrowRight") step(1);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, step]);

  /*
   * The drag: down on a card, move, up, cancel and blur on the window, and
   * `buttons === 0` ends one whose lift was never heard. It writes the same
   * motion values the springs do, so nothing renders while it runs.
   */
  useEffect(() => {
    const stageNode = stageRef.current;

    const end = (commit: boolean) => {
      const g = gestureRef.current;
      gestureRef.current = null;
      stageNode?.removeAttribute("data-carry");
      const s = sizeRef.current;
      if (!g?.live || !s) return;

      /* a flick that has been held still is not a flick */
      if (performance.now() - g.lastT > FLICK_WINDOW) g.velocity = 0;
      const dir: 1 | -1 = (g.dx || g.velocity) > 0 ? 1 : -1;
      const t = tuneRef.current;
      const flung =
        Math.abs(g.velocity) > t.flick && Math.sign(g.velocity) === dir;

      if (g.mode === "stack") {
        if (
          commit &&
          count > 1 &&
          (Math.abs(g.dx) > s.cardW * t.throwShare || flung)
        ) {
          throwBack(dir);
          return;
        }
        send(g.id, stackPose(0, s, spreadRef.current, t.fan), move(false));
        return;
      }

      const opened = openRef.current;
      if (opened === null) return;
      const next =
        commit && (Math.abs(g.dx) > s.bigW * t.pageShare || flung)
          ? Math.min(count - 1, Math.max(0, opened - dir))
          : opened;
      setOpen(next);
      /* an unchanged `open` renders nothing, so put the strip back here */
      for (let i = 0; i < count; i++) {
        send(i, carouselPose(i - next, s, 0), move(false));
      }
    };

    const onMove = (event: PointerEvent) => {
      const g = gestureRef.current;
      const s = sizeRef.current;
      if (!g || !s || event.pointerId !== g.pointerId) return;
      if (event.buttons === 0) {
        end(false);
        return;
      }
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;
      if (!g.live) {
        if (Math.abs(dx) < SLOP) {
          /* a vertical start is the page scrolling, not a swipe */
          if (Math.abs(dy) > SLOP) gestureRef.current = null;
          return;
        }
        g.live = true;
        draggedRef.current = true;
        stageNode?.setAttribute("data-carry", "");
      }

      const now = performance.now();
      const dt = now - g.lastT;
      if (dt > 0) {
        g.velocity =
          ((event.clientX - g.lastX) / dt) * 1000 * 0.6 + g.velocity * 0.4;
      }
      g.lastX = event.clientX;
      g.lastT = now;
      g.dx = dx;

      if (g.mode === "stack") {
        const t = tuneRef.current;
        const base = stackPose(0, s, spreadRef.current, t.fan);
        send(
          g.id,
          {
            ...base,
            cx: base.cx + dx,
            cy: base.cy + Math.abs(dx) * 0.04,
            rotate: base.rotate + dx * t.twist,
          },
          null,
        );
        return;
      }

      const opened = openRef.current;
      if (opened === null) return;
      const drag = resist(dx, opened, count);
      for (let i = 0; i < count; i++) {
        send(i, carouselPose(i - opened, s, drag), null);
      }
    };

    const onUp = (event: PointerEvent) => {
      if (event.pointerId === gestureRef.current?.pointerId) end(true);
    };
    const onCancel = (event: Event) => {
      const g = gestureRef.current;
      if (event instanceof PointerEvent && event.pointerId !== g?.pointerId) {
        return;
      }
      end(false);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onCancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
    };
  }, [count, move, send, throwBack]);

  const press = (i: number, event: React.PointerEvent) => {
    if (event.button !== 0) return;
    draggedRef.current = false;
    const opened = openRef.current;
    const front = orderRef.current[0];
    /* the pile only lets its front card go, and the carousel only its middle */
    if (
      opened === null
        ? i !== front || leavingRef.current !== null
        : i !== opened
    ) {
      return;
    }
    gestureRef.current = {
      id: i,
      pointerId: event.pointerId,
      mode: opened === null ? "stack" : "carousel",
      startX: event.clientX,
      startY: event.clientY,
      dx: 0,
      live: false,
      lastX: event.clientX,
      lastT: performance.now(),
      velocity: 0,
    };
  };

  const click = (i: number, event: React.MouseEvent) => {
    /* a drag ends in a click on the card it started on */
    if (draggedRef.current && event.detail !== 0) {
      draggedRef.current = false;
      return;
    }
    if (open === null) {
      openedByKey.current = event.detail === 0;
      openPhoto(i);
    } else if (i !== open) {
      setOpen(i);
    }
  };

  const keydown = (i: number, event: React.KeyboardEvent) => {
    if (open !== null || i !== order[0]) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      throwBack(event.key === "ArrowLeft" ? -1 : 1);
    }
  };

  /* hover leans the pile out. Mouse and pen only, and the leave waits a frame
     so crossing from one card to the next is no dip */
  const enter = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    cancelAnimationFrame(leaveFrame.current);
    if (openRef.current === null) setSpread(true);
  };
  const leave = () => {
    cancelAnimationFrame(leaveFrame.current);
    leaveFrame.current = requestAnimationFrame(() => setSpread(false));
  };

  const zIndex = (i: number) => {
    if (open !== null) {
      const far = Math.abs(i - open);
      return far === 0 ? 50 : far === 1 ? 40 : 30;
    }
    if (i === leaving) return 55;
    return 45 - order.indexOf(i);
  };

  const current = open === null ? undefined : photos[open];

  return (
    <div className={cn("w-full", className)}>
      <div
        ref={stageRef}
        className="relative h-130 w-full select-none overflow-hidden rounded-lg bg-muted/40 ring-1 ring-border ring-inset data-carry:cursor-grabbing data-carry:[&_*]:cursor-grabbing"
      >
        <p aria-live="polite" className="sr-only">
          {current
            ? `${current.title}, photo ${(open ?? 0) + 1} of ${count}`
            : ""}
        </p>

        {/* the modal's ground. A real, labelled button so a press on it closes,
            out of the tab order since the close control is the keyboard's way,
            and inert while shut so nothing can reach it */}
        <motion.button
          type="button"
          tabIndex={-1}
          aria-label="Close the photo"
          inert={open === null}
          onClick={close}
          initial={false}
          animate={{ opacity: open === null ? 0 : 1 }}
          transition={{
            duration: reduce ? 0.12 : 0.2,
            ease: [0.23, 1, 0.32, 1],
          }}
          className="absolute inset-0 z-20 cursor-default bg-background"
        />

        {stage
          ? photos.map((photo, i) => {
              const v = values[i];
              if (!v) return null;
              const front = open === null ? i === order[0] : i === open;
              /* two places off the open photo a card is transparent, so it is
                 out of reach as well as out of sight */
              const hidden = open !== null && Math.abs(i - open) > 1;
              return (
                <motion.button
                  key={photo.id}
                  ref={(node) => {
                    cardRefs.current[i] = node;
                  }}
                  type="button"
                  tabIndex={front ? 0 : -1}
                  inert={hidden}
                  aria-label={
                    open === null
                      ? `Open ${photo.title}, photo ${i + 1} of ${count}`
                      : photo.title
                  }
                  aria-describedby={open === null && front ? howId : undefined}
                  onPointerDown={(event) => press(i, event)}
                  onPointerEnter={enter}
                  onPointerLeave={leave}
                  onClick={(event) => click(i, event)}
                  onKeyDown={(event) => keydown(i, event)}
                  style={{
                    x: v.x,
                    y: v.y,
                    rotate: v.rotate,
                    width: v.width,
                    height: v.height,
                    opacity: v.opacity,
                    zIndex: zIndex(i),
                    boxShadow: SHADOW,
                  }}
                  className={cn(
                    "absolute top-1/2 left-1/2 touch-pan-y overflow-hidden rounded-xl bg-muted",
                    /* the focus mark is an outline, since a ring is a
                       box-shadow and would replace the card's own lift */
                    "focus-visible:outline-2 focus-visible:outline-foreground/40 focus-visible:outline-offset-2",
                    front ? "cursor-grab" : "cursor-pointer",
                  )}
                >
                  {/* biome-ignore lint/performance/noImgElement: a pre-sized file or a caller's own URL, which next/image has nothing to optimise */}
                  <img
                    src={photo.src}
                    alt=""
                    draggable={false}
                    className="pointer-events-none size-full select-none object-cover"
                  />
                  {/* a 1px inset outline at 10% black, white in the dark, so
                      the edge of the picture holds on any ground */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-black/10 ring-inset dark:ring-white/10"
                  />
                </motion.button>
              );
            })
          : null}

        <span id={howId} className="sr-only">
          Drag it sideways or press the left and right arrow keys to send it to
          the back. Press Enter to open it.
        </span>

        <AnimatePresence initial={false}>
          {open !== null && size && stage ? (
            <motion.div
              key="chrome"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: reduce ? 0 : 0.08 } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: reduce ? 0.12 : 0.2 }}
              className="pointer-events-none absolute inset-0 z-60"
            >
              <div className="pointer-events-auto absolute top-3 right-3">
                <button
                  ref={closeRef}
                  type="button"
                  aria-label="Close the photo (Escape)"
                  onClick={close}
                  className={CONTROL}
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <div className="-translate-y-1/2 pointer-events-auto absolute top-1/2 left-3">
                <button
                  type="button"
                  aria-label="Previous photo"
                  disabled={open === 0}
                  onClick={() => step(-1)}
                  className={CONTROL}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </button>
              </div>
              <div className="-translate-y-1/2 pointer-events-auto absolute top-1/2 right-3">
                <button
                  type="button"
                  aria-label="Next photo"
                  disabled={open === count - 1}
                  onClick={() => step(1)}
                  className={CONTROL}
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </button>
              </div>

              <div
                style={{ top: captionTop(stage.h, size) }}
                className="absolute inset-x-0 flex flex-col items-center"
              >
                {/* the title and the one beside it share a cell, so the swap
                    is a crossfade with no jump in the layout */}
                <span className="grid justify-items-center whitespace-nowrap text-foreground text-sm">
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={current?.id}
                      initial={{ opacity: 0, filter: "blur(2px)" }}
                      animate={{ opacity: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, filter: "blur(2px)" }}
                      transition={{
                        duration: reduce ? 0.1 : 0.2,
                        ease: [0.23, 1, 0.32, 1],
                      }}
                      className="col-start-1 row-start-1"
                    >
                      {current?.title}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {open + 1} of {count}
                </span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {hint ? (
        <p className="mt-3 text-pretty text-center text-muted-foreground text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
