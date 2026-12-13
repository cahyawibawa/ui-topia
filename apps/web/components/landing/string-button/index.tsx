/**
 * Adapted from the string-button lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

"use client";

import { useReducedMotion } from "motion/react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import {
  CALM,
  DT,
  type Hand,
  inside,
  LIVELY,
  type Loop,
  MAX_STEPS,
  measure,
  nearest,
  POP,
  PRESS,
  pill,
  pluck,
  pop,
  rest,
  settled,
  step,
} from "./rope";
import { drawWarp, makeWarp, type Warp } from "./warp";

/*
 * A button drawn as one thin string. Grab its edge and pull, and the string
 * stretches out to the hand in a tent and thins as it goes. Let go and it
 * snaps back and wobbles, the wave running round the loop. Pull it too far
 * and it slips off the hand. Press the middle and the loop gives, then pops.
 *
 * **Nothing renders.** The loop, the hand and the press are refs, and one
 * frame loop paints the canvas, label and all, from them. It runs only
 * while the stage is on screen and the string is moving.
 */

/** how close to the string a press grabs it rather than the button (px) */
const GRAB = { mouse: 12, touch: 22 };
/** a held point slips off the hand this far from its rest place, as a share of the stage's short side */
const SLIP = 0.46;
/** how fast a grabbed point closes the gap to the hand (s) */
const SNAP_IN = 0.06;
/** a hand still for longer than this before letting go throws nothing (ms) */
const STILL = 60;
/** the fastest a release may fling the string (px/s) */
const FLING_MAX = 2400;
/** an arrow key's pluck (px/s) */
const KICK = 520;
/** the press eases in and out on these (s) */
const PRESS_IN = 0.04;
const PRESS_OUT = 0.05;
/** the string's width at rest, and the least it thins to (px) */
const LINE = 1.6;
const LINE_MIN = 0.7;

/**
 * The button's own hues: plain and neutral, the way a primary action reads on
 * a page of its own colour. Near-black on the light page, near-white on the
 * dark one, so it never sinks into the background. The face runs from a
 * slightly lighter top to a deeper foot, the string is the deepest step so it
 * still reads as a cord laid round the face, and the shadow is a soft grey.
 */
const INK_ON_LIGHT = {
  top: "#2c2c31",
  foot: "#151518",
  string: "#050506",
  shadow: "rgb(0 0 0 / 0.26)",
  label: "#ffffff",
};
const INK_ON_DARK = {
  top: "#ffffff",
  foot: "#dcdce1",
  string: "#a4a4ad",
  shadow: "rgb(255 255 255 / 0.12)",
  label: "#111114",
};

/** The theme is a `dark` class on the root, so read it where it is drawn rather than through a hook */
const pickInk = () =>
  document.documentElement.classList.contains("dark")
    ? INK_ON_DARK
    : INK_ON_LIGHT;

/**
 * The share of the remaining distance to cover in `dt` seconds, given a time
 * constant `tau` in seconds. A fixed share per frame is a different curve on
 * every display; a share per second, converted with the frame's own `dt`, is
 * one speed on all of them.
 */
const approach = (tau: number, dt: number) => 1 - Math.exp(-dt / tau);

type Cursor = "none" | "grab" | "press" | "held";

export interface StringButtonProps {
  /** The text on the face. */
  label?: string;
  /** Called when a press is let go on the button, or Enter or Space is pressed. */
  onPress?: () => void;
  /** Draw the stage's own fill and hairline. Turn off to lay the button over a page. */
  frame?: boolean;
  /** The pill's width in px. By default it is a share of the stage's width, between 150 and 230. */
  width?: number;
  /** Classes for the stage, which the button is centred in. */
  className?: string;
}

export default function StringButton({
  label = "Pull me",
  onPress,
  frame: framed = true,
  width: pillWidth,
  className,
}: StringButtonProps) {
  const reduced = useReducedMotion() ?? false;
  const howId = useId();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const focus = useRef<HTMLButtonElement>(null);
  const grip = useRef<HTMLDivElement>(null);

  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const onPressRef = useRef(onPress);
  onPressRef.current = onPress;

  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const loop = useRef<Loop | null>(null);
  const warp = useRef<Warp | null>(null);
  const hand = useRef<Hand>({ held: -1, x: 0, y: 0, vx: 0, vy: 0 });
  // the pointer behind the hand: where it is, the gap a grab closes, and when it last moved
  const pointer = useRef<{
    id: number;
    kind: "pull" | "press";
    mouse: boolean;
    x: number;
    y: number;
    ox: number;
    oy: number;
    t: number;
  } | null>(null);
  const press = useRef({ at: 0, goal: 0 });
  const visible = useRef(false);
  const raf = useRef(0);
  const last = useRef(0);
  const spare = useRef(0);

  const tuning = () => (reducedRef.current ? CALM : LIVELY);
  const scaleNow = () => 1 - PRESS * press.current.at;

  /* ---------------------------------------------------------------- paint */

  const paint = () => {
    const c = canvas.current;
    const l = loop.current;
    if (!c || !l) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const { w, h, dpr } = size.current;
    const { n, x, y } = l;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // through the midpoints, so the loop is smooth between its points, and
    // kept as its own path, since the label's triangles each begin a new one
    const outline = new Path2D();
    outline.moveTo((x[n - 1]! + x[0]!) / 2, (y[n - 1]! + y[0]!) / 2);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      outline.quadraticCurveTo(
        x[i]!,
        y[i]!,
        (x[i]! + x[j]!) / 2,
        (y[i]! + y[j]!) / 2,
      );
    }
    outline.closePath();

    ctx.save();
    // the light comes from above the button wherever the hand has pulled it
    const r = -l.ry[0]!;
    const face = ctx.createLinearGradient(0, l.body.y - r, 0, l.body.y + r);
    const ink = pickInk();
    face.addColorStop(0, ink.top);
    face.addColorStop(1, ink.foot);
    ctx.shadowColor = ink.shadow;
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = face;
    ctx.fill(outline);
    ctx.restore();

    // the label is drawn on the face, under the string, and bends with it.
    // Clipped to the face too, so an edge pulled across it covers the letters
    // it passes rather than leaving them floating off the button
    if (warp.current) {
      ctx.save();
      ctx.clip(outline);
      drawWarp(ctx, warp.current, l, dpr);
      ctx.restore();
    }

    // the string thins as it stretches, as a rubber band does
    const { length } = measure(l);
    ctx.lineWidth = Math.max(
      LINE_MIN,
      LINE * Math.sqrt(l.perimeter / Math.max(length, 1)),
    );
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink.string;
    ctx.stroke(outline);
  };

  /* ----------------------------------------------------------------- loop */

  const tick = (now: number) => {
    raf.current = 0;
    const l = loop.current;
    if (!l) return;
    const dt = Math.min(0.05, last.current ? (now - last.current) / 1000 : DT);
    last.current = now;

    const p = press.current;
    p.at +=
      (p.goal - p.at) * approach(p.goal > p.at ? PRESS_IN : PRESS_OUT, dt);
    if (Math.abs(p.goal - p.at) < 0.001) p.at = p.goal;

    // a grab closes the gap between the string and the hand over a moment
    const o = pointer.current;
    const k = hand.current;
    if (o && o.kind === "pull" && k.held >= 0) {
      const keep = 1 - approach(SNAP_IN, dt);
      o.ox *= keep;
      o.oy *= keep;
      k.x = o.x + o.ox;
      k.y = o.y + o.oy;
    }

    spare.current += dt;
    let steps = 0;
    const tune = tuning();
    const scale = scaleNow();
    while (spare.current >= DT && steps < MAX_STEPS) {
      step(l, tune, k, scale);
      spare.current -= DT;
      steps++;
    }
    if (steps === MAX_STEPS) spare.current = 0;

    paint();

    const moving = k.held >= 0 || p.at !== p.goal || !settled(l, scaleNow());
    if (!moving) rest(l, scaleNow());
    if (visible.current && moving) run();
    else {
      last.current = 0;
      spare.current = 0;
    }
  };

  const tickRef = useRef(tick);
  tickRef.current = tick;

  const run = () => {
    if (raf.current) return;
    raf.current = requestAnimationFrame((now) => tickRef.current(now));
  };

  /* ---------------------------------------------------------- size, view */

  useEffect(() => {
    const el = stage.current;
    const c = canvas.current;
    if (!el || !c) return;
    let alive = true;

    // the label is drawn in the font the hidden span is set in, once it has loaded
    const stick = () => {
      const l = loop.current;
      const t = text.current;
      if (!l || !t) return;
      const css = getComputedStyle(t);
      const raw = t.textContent ?? "";
      const shown =
        css.textTransform === "lowercase"
          ? raw.toLowerCase()
          : css.textTransform === "uppercase"
            ? raw.toUpperCase()
            : raw;
      const font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      // drawn denser than the screen, so a stretched letter stays sharp
      const density = Math.min(4, size.current.dpr * 2);
      warp.current = makeWarp(l, shown, font, pickInk().label, density);
    };

    const fit = () => {
      const { width, height } = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      size.current = { w: width, h: height, dpr };
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
      // the button keeps a button's proportions at every stage width
      const bw = pillWidth ?? Math.min(230, Math.max(150, width * 0.36));
      const bh = pillWidth ? bw * 0.36 : Math.min(66, Math.max(52, bw * 0.3));
      loop.current = pill(width / 2, height / 2, bw, bh);
      hand.current.held = -1;
      pointer.current = null;
      for (const box of [focus.current, grip.current]) {
        if (!box) continue;
        const pad = box === grip.current ? GRAB.touch : 0;
        Object.assign(box.style, {
          left: `${width / 2 - bw / 2 - pad}px`,
          top: `${height / 2 - bh / 2 - pad}px`,
          width: `${bw + 2 * pad}px`,
          height: `${bh + 2 * pad}px`,
        });
      }
      stick();
      paint();
    };
    fit();
    void document.fonts.ready.then(() => {
      if (!alive) return;
      stick();
      paint();
    });
    const resize = new ResizeObserver(fit);
    resize.observe(el);

    // a theme change swaps the face and the label's colour without moving the button
    const theme = new MutationObserver(() => {
      stick();
      paint();
    });
    theme.observe(document.documentElement, {
      attributeFilter: ["class"],
      attributes: true,
    });

    const view = new IntersectionObserver(([entry]) => {
      visible.current = entry?.isIntersecting ?? false;
      if (visible.current) run();
    });
    view.observe(el);

    return () => {
      alive = false;
      resize.disconnect();
      theme.disconnect();
      view.disconnect();
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [label, pillWidth]);

  /* ------------------------------------------------------------- gestures */

  const setCursor = (cursor: Cursor) => {
    const el = stage.current;
    if (el && el.dataset.cursor !== cursor) el.dataset.cursor = cursor;
  };

  /** What a press at (x, y) would do, for a mouse that is not holding anything */
  const cursorAt = (l: Loop, x: number, y: number): Cursor =>
    nearest(l, x, y).distance <= GRAB.mouse
      ? "grab"
      : inside(l, x, y)
        ? "press"
        : "none";

  /** Whether (x, y) is on or inside the button at rest, with the grab margin */
  const insidePill = (l: Loop, x: number, y: number) => {
    const r = -l.ry[0]!;
    const half = Math.max(...l.rx) - r;
    const dx = Math.max(0, Math.abs(x - l.home.x) - half);
    return Math.hypot(dx, y - l.home.y) <= r + GRAB.mouse;
  };

  const local = (e: { clientX: number; clientY: number }) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    // the hand stays a little inside the stage, so the string never leaves it
    return {
      x: Math.min(r.width - 4, Math.max(4, e.clientX - r.left)),
      y: Math.min(r.height - 4, Math.max(4, e.clientY - r.top)),
    };
  };

  const letGo = useRef<(released: boolean) => void>(() => {});
  letGo.current = (released) => {
    const o = pointer.current;
    if (!o) return;
    pointer.current = null;
    const el = stage.current;
    if (el?.hasPointerCapture(o.id)) el.releasePointerCapture(o.id);
    const k = hand.current;
    const l = loop.current;
    if (o.kind === "pull") {
      // a hand that stopped before letting go, or a cut-off drag, throws nothing
      if (
        !released ||
        performance.now() - o.t > STILL ||
        reducedRef.current ||
        !l
      ) {
        k.vx = k.vy = 0;
      }
      if (l && k.held >= 0) {
        l.vx[k.held] = k.vx;
        l.vy[k.held] = k.vy;
      }
      k.held = -1;
    } else {
      press.current.goal = 0;
      if (released && l && !reducedRef.current) pop(l, POP);
      if (released) onPressRef.current?.();
    }
    // the mouse is still where it let go, so the cursor says what is under it
    // now rather than falling back to the arrow. A pull lets go with the string
    // still under it, so it is read against the button the string returns to
    let cursor: Cursor = "none";
    if (o.mouse && l)
      cursor =
        o.kind === "pull" && !insidePill(l, o.x, o.y)
          ? "none"
          : cursorAt(l, o.x, o.y);
    setCursor(cursor);
    run();
  };

  useEffect(() => {
    const release = (e: PointerEvent) => {
      if (pointer.current?.id === e.pointerId)
        letGo.current(e.type === "pointerup");
    };
    const cut = () => letGo.current(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", cut);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", cut);
    };
  }, []);

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    const l = loop.current;
    if (!l || pointer.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const { x, y } = local(e);
    const reach = e.pointerType === "touch" ? GRAB.touch : GRAB.mouse;
    const near = nearest(l, x, y);
    if (near.distance <= reach) {
      e.preventDefault();
      pointer.current = {
        id: e.pointerId,
        kind: "pull",
        mouse: e.pointerType === "mouse",
        x,
        y,
        ox: l.x[near.at]! - x,
        oy: l.y[near.at]! - y,
        t: performance.now(),
      };
      hand.current = {
        held: near.at,
        x: l.x[near.at]!,
        y: l.y[near.at]!,
        vx: 0,
        vy: 0,
      };
      setCursor("held");
    } else if (inside(l, x, y)) {
      pointer.current = {
        id: e.pointerId,
        kind: "press",
        mouse: e.pointerType === "mouse",
        x,
        y,
        ox: 0,
        oy: 0,
        t: performance.now(),
      };
      press.current.goal = 1;
    } else return;
    stage.current?.setPointerCapture(e.pointerId);
    run();
  };

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const l = loop.current;
    if (!l) return;
    const { x, y } = local(e);
    const o = pointer.current;
    if (!o) {
      // nothing held: say what a press here would do
      if (e.pointerType === "mouse") setCursor(cursorAt(l, x, y));
      return;
    }
    if (o.id !== e.pointerId) return;
    if (e.pointerType === "mouse" && e.buttons === 0)
      return letGo.current(false);
    const now = performance.now();
    const gap = Math.max(8, now - o.t);
    const k = hand.current;
    if (o.kind === "pull" && k.held >= 0) {
      // the hand's speed, smoothed over a few events, is what a release flings
      const keep = 1 - approach(0.03, gap / 1000);
      const vx = ((x - o.x) * 1000) / gap;
      const vy = ((y - o.y) * 1000) / gap;
      k.vx = Math.max(
        -FLING_MAX,
        Math.min(FLING_MAX, k.vx * (1 - keep) + vx * keep),
      );
      k.vy = Math.max(
        -FLING_MAX,
        Math.min(FLING_MAX, k.vy * (1 - keep) + vy * keep),
      );
      // pulled too far, it slips off the hand
      const homeX = l.body.x + l.rx[k.held]!;
      const homeY = l.body.y + l.ry[k.held]!;
      const limit = SLIP * Math.min(size.current.w, size.current.h);
      if (Math.hypot(x - homeX, y - homeY) > limit) {
        o.x = x;
        o.y = y;
        o.t = now;
        return letGo.current(true);
      }
    }
    o.x = x;
    o.y = y;
    o.t = now;
    run();
  };

  /* ------------------------------------------------------------- keyboard */

  const tap = () => {
    const l = loop.current;
    if (!l) return;
    press.current.goal = 1;
    run();
    window.setTimeout(() => {
      if (pointer.current) return;
      press.current.goal = 0;
      if (!reducedRef.current) pop(l, POP);
      onPressRef.current?.();
      run();
    }, 90);
  };

  const key = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const l = loop.current;
    if (!l) return;
    const ways: Record<string, [number, number]> = {
      ArrowRight: [1, 0],
      ArrowLeft: [-1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const way = ways[e.key];
    if (!way) return;
    e.preventDefault();
    pluck(l, way[0], way[1], KICK * (e.shiftKey ? 2 : 1));
    run();
  };

  // a click with no pointer behind it is the keyboard's Enter or Space, or an
  // assistive technology, and presses it the way a hand does
  const click = (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) tap();
  };

  /* --------------------------------------------------------------- render */

  return (
    <div
      className={cn(
        "relative aspect-8/5 min-h-78 w-full min-w-0 touch-pan-y select-none overflow-hidden data-[cursor=grab]:cursor-grab data-[cursor=held]:cursor-grabbing data-[cursor=press]:cursor-pointer",
        framed && "rounded-lg bg-muted/50",
        className,
      )}
      data-cursor="none"
      data-slot="string-button"
      onPointerDown={down}
      onPointerLeave={() => {
        if (!pointer.current) setCursor("none");
      }}
      onPointerMove={move}
      ref={stage}
    >
      <canvas
        className="pointer-events-none absolute inset-0 size-full"
        ref={canvas}
      />
      {/* the button and a margin round it take touches as gestures, not scrolls */}
      <div aria-hidden="true" className="absolute touch-none" ref={grip} />
      <span
        aria-hidden="true"
        className="pointer-events-none invisible absolute top-0 left-0 whitespace-nowrap font-medium text-sm"
        ref={text}
      >
        {label}
      </span>
      <button
        aria-describedby={howId}
        aria-label={label}
        className="pointer-events-none absolute rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        onClick={click}
        onKeyDown={key}
        ref={focus}
        type="button"
      />
      <span className="sr-only" id={howId}>
        Press Enter or Space to press it. Use the arrow keys to pluck its edge.
        Hold Shift to pluck harder.
      </span>
      {framed && (
        <div className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-border ring-inset" />
      )}
    </div>
  );
}
