"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type FocusEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { SectionIcon } from "@/components/docs/section-icon";
import { playSound } from "@/lib/sounds";
import { cn } from "@/lib/utils";

export type NavGroup = {
  id: string;
  title: string;
  href: string;
  sections: {
    title: string;
    icon: string;
    items: { title: string; url: string; soon?: boolean; isNew?: boolean }[];
  }[];
};

const NEW_TAG_SEEN = "uitopia:new-tag-seen";

/** Set once the swipe has played, so a reload or a remounted menu doesn't replay it. */
let newTagPlayed = false;

function hasSeenNewTag() {
  if (newTagPlayed) return true;
  try {
    return sessionStorage.getItem(NEW_TAG_SEEN) === "1";
  } catch {
    return false;
  }
}

/** "new" with a marker stripe swiped behind it, like the yellow label on the calendar demo. */
function NewTag() {
  const reduce = useReducedMotion();
  const [seen, setSeen] = useState<boolean | null>(null);

  // Read after mount so the server and first client render agree; the swipe
  // waits for it so a tag already seen this session snaps in instead.
  useEffect(() => setSeen(hasSeenNewTag()), []);

  return (
    <span className="relative px-1.5 font-semibold text-[10px] text-foreground uppercase leading-4 tracking-wider">
      <motion.span
        animate={seen === null ? undefined : { scaleX: 1 }}
        aria-hidden="true"
        className="-skew-x-6 absolute inset-x-0 inset-y-0 origin-left rounded-[2px] bg-yellow-300 dark:bg-yellow-400/35"
        initial={{ scaleX: reduce ? 1 : 0 }}
        onAnimationComplete={() => {
          newTagPlayed = true;
          try {
            sessionStorage.setItem(NEW_TAG_SEEN, "1");
          } catch {}
        }}
        transition={
          seen
            ? { duration: 0 }
            : { duration: 0.45, delay: 0.4, ease: [0.4, 0, 0.2, 1] }
        }
      />
      <span className="relative">new</span>
    </span>
  );
}

type Rect = { x: number; y: number; w: number; h: number };

const INK_PAD_X = 16;
const INK_PAD_Y = 8;

/** A looping ellipse with a little drift, drawn in a 100x100 box that is stretched to the label. */
const INK_PATH =
  "M6 52C4 22 30 6 54 7C80 8 97 24 95 50C93 76 70 93 44 92C20 91 3 74 7 46C9 28 28 14 50 12";

/** Box around a link's label, in the nav's coordinates, with the ring's padding. */
function measureLabel(link: HTMLElement): Rect | null {
  const label = link.querySelector<HTMLElement>("[data-ink-label]");
  if (!label) return null;
  return {
    x: label.offsetLeft - INK_PAD_X,
    y: label.offsetTop - INK_PAD_Y,
    w: label.offsetWidth + INK_PAD_X * 2,
    h: label.offsetHeight + INK_PAD_Y * 2,
  };
}

/**
 * One hand-drawn ring. It moves and resizes with transforms only; the stroke
 * keeps its thickness at any size because it is non-scaling.
 */
function InkRing({
  rect,
  visible,
  drawKey,
  className,
}: {
  rect: Rect;
  visible: boolean;
  /** Bumps to redraw the last stretch of the stroke, like a fresh pen mark. */
  drawKey?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.svg
      animate={{
        x: rect.x,
        y: rect.y,
        scaleX: rect.w / 100,
        scaleY: rect.h / 100,
        opacity: visible ? 1 : 0,
      }}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-0 left-0 size-[100px] overflow-visible",
        className,
      )}
      initial={false}
      preserveAspectRatio="none"
      style={{ transformOrigin: "0 0" }}
      transition={{
        default: reduce
          ? { duration: 0 }
          : { type: "spring", stiffness: 460, damping: 34 },
        opacity: { duration: 0.15, ease: "easeOut" },
      }}
      viewBox="0 0 100 100"
    >
      <motion.path
        animate={{ strokeDashoffset: 0 }}
        d={INK_PATH}
        fill="none"
        initial={{
          strokeDashoffset: reduce || drawKey === undefined ? 0 : 0.35,
        }}
        key={drawKey}
        pathLength={1}
        stroke="currentColor"
        strokeDasharray="1 1"
        strokeLinecap="round"
        strokeWidth={3.25}
        transition={{ duration: 0.24, ease: "easeOut" }}
        vectorEffect="non-scaling-stroke"
      />
    </motion.svg>
  );
}

function useActiveGroup(groups: NavGroup[]) {
  const pathname = usePathname();
  const id = pathname.split("/")[2];
  return { pathname, group: groups.find((g) => g.id === id) ?? groups[0] };
}

export function GroupTabs({
  groups,
  onNavigate,
}: {
  groups: NavGroup[];
  onNavigate?: () => void;
}) {
  const { group } = useActiveGroup(groups);

  return (
    <nav aria-label="Sections" className="flex flex-wrap items-center gap-1">
      {groups.map((item) => (
        <Link
          aria-current={item.id === group?.id ? "true" : undefined}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-muted-foreground text-sm transition-colors hover:text-foreground aria-[current=true]:bg-accent aria-[current=true]:text-foreground"
          href={item.href}
          key={item.id}
          onClick={() => {
            playSound("tap");
            onNavigate?.();
          }}
        >
          {item.title}
        </Link>
      ))}
    </nav>
  );
}

export function SidebarNav({
  groups,
  onNavigate,
  className,
  revealFrom,
}: {
  groups: NavGroup[];
  onNavigate?: () => void;
  className?: string;
  /** Tags each section with data-reveal (staggered from this index) for the mobile menu. */
  revealFrom?: number;
}) {
  const { pathname, group } = useActiveGroup(groups);
  const navRef = useRef<HTMLElement>(null);
  const focusedLink = useRef<HTMLElement | null>(null);
  const [focus, setFocus] = useState<{ rect: Rect; draw: number } | null>(null);
  const [focusVisible, setFocusVisible] = useState(false);

  // Fonts, wrapping and the mobile sheet all move labels after the first measure.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(() => {
      const link = focusedLink.current;
      const rect = link && measureLabel(link);
      if (rect) setFocus((f) => (f ? { ...f, rect } : f));
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  if (!group) return null;

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const link = (event.target as HTMLElement).closest<HTMLElement>("a");
    // Mouse clicks focus too; only the keyboard gets the ring, and a click
    // after keyboard use takes it away.
    if (!link?.matches(":focus-visible")) {
      focusedLink.current = null;
      setFocusVisible(false);
      return;
    }
    const rect = measureLabel(link);
    if (!rect) return;
    focusedLink.current = link;
    setFocus((f) => ({ rect, draw: (f?.draw ?? 0) + (focusVisible ? 1 : 2) }));
    setFocusVisible(true);
  };

  // Clicking the link that already has keyboard focus fires no new focus event.
  const onPointerDown = () => setFocusVisible(false);

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null))
      return;
    focusedLink.current = null;
    setFocusVisible(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = [
      ...event.currentTarget.querySelectorAll<HTMLElement>("a[href]"),
    ];
    const from = links.indexOf(document.activeElement as HTMLElement);
    if (from === -1) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    links[(from + step + links.length) % links.length]?.focus();
  };

  return (
    <nav
      aria-label="Documentation"
      className={cn("relative text-sm", className)}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      ref={navRef}
    >
      {group.sections.map((section, i) => (
        <div
          className="mb-6"
          data-reveal={revealFrom === undefined ? undefined : ""}
          key={section.title}
          style={
            revealFrom === undefined
              ? undefined
              : ({ "--reveal-i": revealFrom + i } as React.CSSProperties)
          }
        >
          <p className="mb-2 flex items-center gap-2 px-2 font-medium">
            <SectionIcon name={section.icon} />
            {section.title}
          </p>
          <ul className="flex flex-col gap-px">
            {section.items.map((item) => {
              return (
                <li key={item.url}>
                  {item.soon ? (
                    <span
                      aria-disabled="true"
                      className="block cursor-not-allowed rounded-lg px-2 py-1.5 text-muted-foreground/50"
                    >
                      {item.title}
                    </span>
                  ) : (
                    <Link
                      aria-current={pathname === item.url ? "page" : undefined}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 text-muted-foreground outline-hidden transition-colors hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground"
                      href={item.url}
                      onClick={() => {
                        playSound("tap");
                        onNavigate?.();
                      }}
                    >
                      <span data-ink-label>{item.title}</span>
                      {item.isNew && <NewTag />}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {focus && (
        <InkRing
          className="text-foreground"
          drawKey={focus.draw}
          rect={focus.rect}
          visible={focusVisible}
        />
      )}
    </nav>
  );
}
