"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/*
 * A table of contents whose rail steps in with each heading level and bends
 * out around the section you are on. The rail is one path sampled along y: a
 * base x per row (a nested row sits further in, the rail jogs between them),
 * plus a bump around the active and hovered rows. Rows are measured, so a
 * heading that wraps is fine.
 */

export type BendTocItem = {
  id: string;
  label: string;
  /** Nesting level. 0 is flush with the rail; each level steps it in. */
  depth?: number;
};

const INDENT = 12;
const BEND = 5;
const PAD = 6;
const STEP = 2;
const GAP = 16;
const RAIL_X = 1;
const SPRING = { stiffness: 380, damping: 34, mass: 0.7 };

type Geometry = {
  centres: number[];
  halves: number[];
  xs: number[];
  height: number;
};

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** The rail's x at `y` before any bend: flat on a row, a smooth jog between rows. */
function baseX(g: Geometry, y: number) {
  const { centres, xs } = g;
  const last = centres.length - 1;
  const c = (i: number) => centres[i] ?? 0;
  const x = (i: number) => xs[i] ?? 0;
  if (y <= c(0)) return x(0);
  if (y >= c(last)) return x(last);
  let i = 0;
  while (c(i + 1) < y) i++;
  if (x(i) === x(i + 1)) return x(i);
  const gap = c(i + 1) - c(i);
  const t = smooth((y - (c(i) + gap * 0.3)) / (gap * 0.4));
  return x(i) + (x(i + 1) - x(i)) * t;
}

function bump(y: number, c: number, reach: number) {
  const d = Math.abs(y - c);
  return d >= reach ? 0 : (1 + Math.cos((Math.PI * d) / reach)) / 2;
}

function railPath(
  g: Geometry,
  from: number,
  to: number,
  bends: [number, number, number][],
) {
  if (g.centres.length === 0) return "";
  const start = Math.max(0, from);
  const end = Math.min(g.height, to);
  let d = "";
  for (let y = start; y <= end + 0.01; y += STEP) {
    let bend = 0;
    for (const [c, half, a] of bends) {
      if (a > 0.01) bend = Math.max(bend, a * bump(y, c, half + PAD));
    }
    d += `${d ? "L" : "M"}${(baseX(g, y) + bend).toFixed(2)} ${y.toFixed(1)}`;
  }
  return d;
}

export function BendToc({
  items,
  value,
  defaultValue,
  onValueChange,
  title = "On this page",
  className,
}: {
  items: BendTocItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  title?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState(defaultValue ?? items[0]?.id);
  const active = value ?? inner;
  const [hover, setHover] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const [revision, setRevision] = useState(0);

  const listRef = useRef<HTMLUListElement>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const geo = useRef<Geometry>({ centres: [], halves: [], xs: [], height: 0 });

  const config = reduce ? { duration: 0 } : SPRING;
  const activeY = useSpring(0, config);
  const activeH = useSpring(16, config);
  const activeA = useSpring(0, config);
  const hoverY = useSpring(0, config);
  const hoverH = useSpring(16, config);
  const hoverA = useSpring(0, config);
  const hoverSeen = useMotionValue(0);
  const tick = useMotionValue(0);

  const indexOf = (id: string | null | undefined) =>
    items.findIndex((item) => item.id === id);

  // Measure on layout and whenever the list resizes (a wrapped heading, a font load).
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const centres: number[] = [];
      const halves: number[] = [];
      const xs: number[] = [];
      items.forEach((item, i) => {
        const row = rows.current[i];
        centres.push(row ? row.offsetTop + row.offsetHeight / 2 : 0);
        halves.push(row ? row.offsetHeight / 2 : 16);
        xs.push(RAIL_X + (item.depth ?? 0) * INDENT);
      });
      geo.current = { centres, halves, xs, height: list.offsetHeight };
      setWidth(Math.max(0, ...xs) + BEND + RAIL_X * 2);
      tick.set(tick.get() + 1);
      setRevision((r) => r + 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [items, tick]);

  useEffect(() => {
    const i = indexOf(active);
    const g = geo.current;
    const centre = g.centres[i];
    const half = g.halves[i];
    if (centre === undefined || half === undefined) {
      activeA.set(0);
      return;
    }
    if (activeA.get() < 0.01) {
      activeY.jump(centre);
      activeH.jump(half);
    }
    activeY.set(centre);
    activeH.set(half);
    activeA.set(BEND);
  }, [active, items, revision]);

  useEffect(() => {
    const i = indexOf(hover);
    const g = geo.current;
    const centre = g.centres[i];
    const half = g.halves[i];
    if (centre === undefined || half === undefined) {
      hoverSeen.set(0);
      hoverA.set(0);
      return;
    }
    // The first hover starts at the pointer, not where the last one ended.
    if (hoverSeen.get() === 0) {
      hoverY.jump(centre);
      hoverH.jump(half);
    }
    hoverSeen.set(1);
    hoverY.set(centre);
    hoverH.set(half);
    hoverA.set(BEND);
  }, [hover, items, revision]);

  const inputs = [activeY, activeH, activeA, hoverY, hoverH, hoverA, tick];
  const all = useTransform(
    inputs,
    ([ay = 0, ah = 0, aa = 0, hy = 0, hh = 0, ha = 0]: number[]) =>
      railPath(geo.current, 0, geo.current.height, [
        [ay, ah, aa],
        [hy, hh, ha],
      ]),
  );
  const lit = useTransform(
    inputs,
    ([ay = 0, ah = 0, aa = 0, hy = 0, hh = 0, ha = 0]: number[]) =>
      railPath(geo.current, ay - ah - PAD, ay + ah + PAD, [
        [ay, ah, aa],
        [hy, hh, ha],
      ]),
  );

  const select = (id: string) => {
    setInner(id);
    onValueChange?.(id);
  };

  return (
    <nav aria-label={title} className={cn("text-sm", className)}>
      <p className="mb-3 font-medium">{title}</p>
      <ul
        className="relative"
        onMouseLeave={() => setHover(null)}
        ref={listRef}
      >
        <svg
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 overflow-visible"
          height="100%"
          width={width}
        >
          <motion.path
            className="stroke-border"
            d={all}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          />
          <motion.path
            className="stroke-foreground"
            d={lit}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          />
        </svg>
        {items.map((item, i) => (
          <li
            key={item.id}
            ref={(el) => {
              rows.current[i] = el;
            }}
          >
            <a
              aria-current={active === item.id ? "location" : undefined}
              className="block py-1.5 pr-2 text-muted-foreground leading-5 transition-colors duration-200 hover:text-foreground aria-[current]:text-foreground"
              href={`#${item.id}`}
              onClick={() => select(item.id)}
              onMouseEnter={() => setHover(item.id)}
              style={{
                paddingLeft: RAIL_X + (item.depth ?? 0) * INDENT + BEND + GAP,
              }}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default BendToc;
