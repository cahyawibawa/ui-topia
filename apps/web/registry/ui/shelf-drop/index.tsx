/**
 * Adapted from the shelf-drop lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { GAP, layoutRow, PRINTS, type Print } from "./items";
import { createSideBag, rollThrow, type Throw } from "./throw";

/*
 * Prints on a picture ledge, and pressing one knocks it off.
 *
 * The point is which side of the shelf it falls on. A card that drops in front
 * of the ledge passes over the fascia and grows on the way down; one that drops
 * behind it goes under the fascia, is hidden by it for a few frames, and comes
 * out below smaller than it went in. Both are the same fall with a different
 * sign on one number, and neither needs a z-index: the scene is `preserve-3d`,
 * which paints by depth, so the fascia is simply a plane at a depth the card is
 * either in front of or behind.
 *
 * **Gravity accelerates and a tumble does not.** A falling body covers ground
 * as the square of the time, which is a quadratic ease-in, while it spins at
 * whatever rate it left with, which is linear. Put both on one curve and the
 * spin appears to speed up as it falls, and the card reads as thrown rather
 * than dropped. So `y` eases in, `rotate` and `x` run linear, and the depth
 * runs linear too, since nothing is pushing the card once it is off the shelf.
 *
 * **The tumble is about the horizontal axis, and it leans the way the card is
 * going.** A print knocked off a ledge topples, it does not spin like a coin on
 * a table: it pivots on the edge it was standing on and goes over forwards or
 * backwards. One coming toward the reader tips its head this way, one going
 * away tips it the other, so the lean and the depth say the same thing twice
 * and the drop is legible before the size difference has had time to show.
 *
 * A card that goes past ninety degrees is showing its back, so it has one: a
 * sheet of plain paper on the other face, `backface-hidden` on both. Without
 * it the picture is drawn mirrored through the card, which is the one thing a
 * printed photograph never does.
 */

/** the frame, and where the ledge's surface sits in it */
const STAGE = 400;
const SURFACE = 214;
/** how much frame is kept clear either side of the row */
const MARGIN = 44;

/**
 * Where the ledge's front face stands, and where a card goes when it is
 * knocked off.
 *
 * A print at rest sits at zero, which is behind the fascia. That is what a
 * ledge is: the lip covers the foot of whatever stands on it, and without the
 * offset the cards look stuck to a painted line instead of standing on a
 * shelf.
 */
const LIP = 26;
/**
 * Far enough that the two sides are told apart by size alone.
 *
 * The occlusion is the honest cue and it is over in a few frames, since a
 * picture ledge is a thin slab and there is not much of it to pass behind. The
 * scale has to carry the rest: at a 1100px perspective these work out to 1.24
 * toward the reader and 0.85 away, so a card that went forward lands half as
 * big again as one that went back.
 */
const FRONT = 215;
const BACK = -195;

/** how far below the frame a card has to get before it is out of sight */
const FLOOR = STAGE + 180;

/** the colour of photographic paper: the mount and the back of a print */
const PAPER = "#f7f6f2";

export interface ShelfDropProps {
  /** what stands on the ledge, in order. Defaults to six landscape prints. */
  prints?: readonly Print[];
  /** the gap between prints, in stage pixels */
  gap?: number;
  /** a line under the stage saying what to do. Pass `false` to hide it. */
  hint?: string | false;
  /** classes for the outer wrapper, which holds the stage and its hint */
  className?: string;
}

export default function ShelfDrop({
  prints = PRINTS,
  gap: gapProp = GAP,
  hint = "Press a print to knock it off the shelf.",
  className,
}: ShelfDropProps) {
  const reduce = useReducedMotion() ?? false;
  /* a negative gap would fold the row over itself */
  const gap = Math.max(0, gapProp);
  const uid = useId();
  const hintId = `${uid}-hint`;
  const [fallen, setFallen] = useState<Record<string, Throw>>({});
  /*
   * A new `prints` array is a new shelf. Throws belong to the old one, and a
   * reused id would otherwise bring a stale fall back with it.
   */
  const [shelf, setShelf] = useState(prints);
  if (shelf !== prints) {
    setShelf(prints);
    setFallen({});
  }
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const row = useMemo(() => layoutRow(prints, gap), [prints, gap]);
  const nextSide = useMemo(() => createSideBag(prints.length), [prints.length]);

  const knock = useCallback(
    (print: Print, index: number, fromKeyboard: boolean) => {
      if (fallen[print.id]) return;
      const roll = rollThrow(nextSide(), index < prints.length / 2);
      setFallen((current) => ({ ...current, [print.id]: roll }));

      /*
       * A knocked card goes inert, so a keyboard user's focus would drop to the
       * page. Hand it to the next print still standing instead, so a row can be
       * cleared with Enter alone.
       */
      if (fromKeyboard) {
        const order = [
          ...prints.slice(index + 1).map((_, i) => index + 1 + i),
          ...prints.slice(0, index).map((_, i) => i),
        ];
        const next = order.find((i) => {
          const candidate = prints[i];
          return candidate && !fallen[candidate.id];
        });
        if (next !== undefined) cards.current[next]?.focus();
      }
    },
    [fallen, nextSide, prints],
  );

  const anyFallen = Object.keys(fallen).length > 0;

  return (
    <div className={cn("w-full", className)}>
      <div
        className="relative w-full select-none overflow-hidden rounded-lg ring-1 ring-border ring-inset"
        style={{
          height: STAGE,
          /*
           * A wall rather than a flat page. Some prints are pale, and on a
           * plain background their mounts were a hairline and nothing else.
           * The light pools above the ledge so the row is the brightest thing
           * in frame.
           */
          backgroundColor: "var(--muted)",
          backgroundImage:
            "radial-gradient(115% 78% at 50% 24%, var(--background) 0%, var(--muted) 50%, color-mix(in oklab, var(--muted), var(--foreground) 7%) 100%)",
        }}
      >
        <Scene rowWidth={row.width + gap}>
          {/* what the row casts on the surface it stands on */}
          <div
            className="absolute left-1/2 rounded-full bg-black/12 blur-md"
            style={{
              width: row.width + gap,
              height: 9,
              top: SURFACE - 5,
              marginLeft: -(row.width + gap) / 2,
            }}
          />

          <div
            className="transform-3d absolute left-1/2"
            style={{
              width: row.width,
              height: SURFACE,
              top: 0,
              marginLeft: -row.width / 2,
            }}
          >
            {prints.map((print, index) => (
              <Card
                key={print.id}
                print={print}
                left={row.left[index] ?? 0}
                thrown={fallen[print.id]}
                order={index}
                reduce={reduce}
                describedBy={hint ? hintId : undefined}
                buttonRef={(node) => {
                  cards.current[index] = node;
                }}
                onKnock={(fromKeyboard) => knock(print, index, fromKeyboard)}
              />
            ))}
          </div>

          <Ledge width={row.width + gap * 4} />
        </Scene>

        {/*
         * The way back. It sits outside the 3D scene, because a plane inside
         * one is subject to the perspective and a control is not part of the
         * picture. Until something has fallen there is nothing to put back, so
         * it is inert rather than just faded.
         */}
        <div className="pointer-events-none absolute top-0 right-0 p-3">
          <motion.button
            type="button"
            onClick={() => {
              setFallen({});
              /* the button goes inert once nothing is down, so hand focus to a print */
              /* the cards are still inert until the next render */
              requestAnimationFrame(() => cards.current[0]?.focus());
            }}
            inert={!anyFallen}
            className={cn(
              "after:-inset-1.5 relative min-h-7 rounded-full bg-background/50 px-3 text-[11px] text-muted-foreground outline-none ring-1 ring-border backdrop-blur-sm transition-colors duration-150 after:absolute hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              anyFallen && "pointer-events-auto cursor-pointer",
            )}
            initial={false}
            animate={{ opacity: anyFallen ? 1 : 0, y: anyFallen ? 0 : 6 }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
            }
          >
            Put them back
          </motion.button>
        </div>
      </div>

      {hint ? (
        <p
          id={hintId}
          className="mt-3 text-pretty text-center text-muted-foreground text-xs"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The 3D scene, fitted to the frame.
 *
 * The row is sized for the column rather than for the narrowest screen it has
 * to survive, and scaled down when the frame is narrower than that. The scale
 * is about the stage's own centre, so the margin it keeps at the sides buys
 * height top and bottom as well.
 */
function Scene({
  rowWidth,
  children,
}: {
  rowWidth: number;
  children: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const fit = () => {
      node.style.setProperty(
        "--fit",
        String(
          Math.max(
            0.05,
            Math.min(1, (node.clientWidth - MARGIN * 2) / rowWidth),
          ),
        ),
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, [rowWidth]);

  return (
    <div
      ref={stage}
      className="transform-3d absolute inset-0 [perspective:1100px]"
      style={{
        perspectiveOrigin: `50% ${SURFACE - 40}px`,
        transform: "scale(var(--fit, 1))",
      }}
    >
      {children}
    </div>
  );
}

/**
 * The ledge: a front face and the edge of its top, at the depth the prints
 * stand behind.
 *
 * It is drawn rather than modelled. A real board is five faces of which a
 * reader sees two, and at this perspective the top face is four pixels of
 * gradient, which a gradient draws for the cost of nothing.
 */
function Ledge({ width }: { width: number }) {
  return (
    <div
      className="transform-3d absolute left-1/2"
      style={{
        width,
        marginLeft: -width / 2,
        top: SURFACE,
        transform: `translateZ(${LIP}px)`,
      }}
    >
      {/* what the ledge throws on the wall under it, which is how it reads as fixed to one */}
      <div
        className="absolute inset-x-3 top-3 h-6 rounded-[50%] bg-black/10 blur-md"
        aria-hidden="true"
      />
      <div
        className="relative h-4 rounded-[3px]"
        style={{
          /*
           * The top face is the first three pixels of this, not a second
           * element. At a 1100px perspective a board seen from slightly above
           * shows about that much of its top, which a gradient stop draws for
           * nothing.
           */
          background:
            "linear-gradient(180deg, color-mix(in oklab, var(--background), white 40%) 0%, var(--background) 22%, var(--background) 48%, var(--muted) 100%)",
          boxShadow:
            "inset 0 1px 0 rgb(255 255 255 / 0.4), inset 0 -1px 0 var(--border), 0 1px 2px rgb(0 0 0 / 0.06)",
        }}
      />
    </div>
  );
}

/** one print, standing until it is knocked off */
function Card({
  print,
  left,
  thrown,
  order,
  reduce,
  describedBy,
  buttonRef,
  onKnock,
}: {
  print: Print;
  left: number;
  thrown: Throw | undefined;
  order: number;
  reduce: boolean;
  describedBy: string | undefined;
  buttonRef: (node: HTMLButtonElement | null) => void;
  onKnock: (fromKeyboard: boolean) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const down = FLOOR - (SURFACE - print.height);

  /*
   * Under reduced motion a knocked card goes out where it stands. The fall is
   * the whole subject here, so there is no gentler version of it to show: what
   * survives is that pressing a print takes it off the shelf, which opacity
   * says on its own.
   */
  const animate = thrown
    ? reduce
      ? { opacity: 0 }
      : {
          y: down,
          x: thrown.drift,
          z: thrown.front ? FRONT : BACK,
          rotate: thrown.spin,
          rotateX: thrown.tilt,
          opacity: 1,
        }
    : { y: 0, x: 0, z: 0, rotate: print.lean, rotateX: 0, opacity: 1 };

  const transition = reduce
    ? { duration: 0.18 }
    : thrown
      ? {
          /* the acceleration, and the only part of the fall that is not linear */
          y: { duration: thrown.fall, ease: [0.45, 0, 0.9, 0.72] as const },
          x: { duration: thrown.fall, ease: "linear" as const },
          z: { duration: thrown.fall, ease: "linear" as const },
          rotate: { duration: thrown.fall, ease: "linear" as const },
          rotateX: { duration: thrown.fall, ease: "linear" as const },
        }
      : {
          /*
           * Putting them back is not the fall reversed. A card rising on the
           * same curve it fell on reads as anti-gravity, so this is a hand
           * setting each one down: a spring with no bounce, and a stagger
           * across the row so the shelf fills rather than appearing at once.
           */
          type: "spring" as const,
          stiffness: 260,
          damping: 30,
          delay: order * 0.05,
        };

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      aria-label={`Knock ${print.title} off the shelf`}
      aria-describedby={describedBy}
      onClick={(event) => onKnock(event.detail === 0)}
      /* touch fires a hover on tap that then sticks, so only a real pointer tips a print */
      onPointerEnter={(event: ReactPointerEvent) => {
        if (event.pointerType !== "touch") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      /* a card that is off the shelf can't be pressed or tabbed to */
      inert={Boolean(thrown)}
      className="transform-3d absolute cursor-pointer rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      style={{
        left,
        width: print.width,
        height: print.height,
        top: SURFACE - print.height,
        /* a standing card pivots on the edge it is standing on, not its middle */
        transformOrigin: "center bottom",
      }}
      initial={false}
      animate={animate}
      transition={transition}
    >
      {/*
       * The hover lives on its own element, inside the one the fall moves.
       * Both want `rotateX` and both want a different curve for it, and a
       * knocked print is mid-fall on a linear tumble while the pointer is still
       * over where it used to be. Two elements is the whole fix: the button
       * owns the fall and the hit area, this owns the nudge, and neither has to
       * know about the other.
       */}
      <motion.span
        className="transform-3d absolute inset-0"
        initial={false}
        animate={{
          rotateX: hovered && !thrown && !reduce ? -5 : 0,
          y: hovered && !thrown && !reduce ? -3 : 0,
        }}
        transition={
          reduce
            ? { duration: 0 }
            : /*
               * Front-loaded rather than a spring. This is a short move, and a
               * spring spends most of a 5 degree travel on the last fraction of
               * a degree, which reads as the shelf being slow rather than as
               * a small move being small.
               */
              { duration: 0.16, ease: [0.16, 1, 0.3, 1] as const }
        }
      >
        <Picture print={print} />
        <Back />
      </motion.span>
    </motion.button>
  );
}

/**
 * The other face: the back of a photographic print, which is paper and nothing
 * else. It is only ever seen for the part of a fall that is past ninety
 * degrees, so it is one fill and one edge.
 */
function Back() {
  return (
    <span
      aria-hidden="true"
      className="backface-hidden absolute inset-0 rounded-[6px]"
      style={{
        transform: "rotateX(180deg)",
        /*
         * Paper, in shadow. The light in this scene pools above the ledge, and
         * a face that has turned far enough to be seen has turned away from
         * it, so the back of a print is darker than its front rather than
         * lighter. It also has to stay visible: a back as pale as the wall made
         * a card vanish the moment it went past ninety degrees. Black at low
         * alpha over the paper is the rule for shading a surface here.
         */
        background: `linear-gradient(158deg, rgb(0 0 0 / 0.07) 0%, rgb(0 0 0 / 0.17) 100%), ${PAPER}`,
        boxShadow:
          "inset 0 0 0 1px rgb(0 0 0 / 0.14), 0 2px 8px rgb(0 0 0 / 0.16)",
      }}
    />
  );
}

/** the print itself: a mount, the photograph, and the gloss across it */
function Picture({ print }: { print: Print }) {
  return (
    <span
      className="backface-hidden absolute inset-0 overflow-hidden rounded-[6px] p-[3px]"
      style={{
        backgroundColor: PAPER,
        boxShadow:
          "0 1px 2px rgb(0 0 0 / 0.14), 0 6px 14px rgb(0 0 0 / 0.10), inset 0 0 0 1px rgb(0 0 0 / 0.06)",
      }}
    >
      <span
        className="relative block size-full overflow-hidden rounded-[3px]"
        style={
          print.src
            ? {
                backgroundImage: `url(${print.src})`,
                backgroundPosition: "center",
                backgroundSize: "cover",
              }
            : {
                background: `radial-gradient(58% 44% at ${print.lightAt}, ${print.light} 0%, transparent 62%), linear-gradient(180deg, ${print.sky} 0%, ${print.sky} 54%, ${print.ground} 54%, ${print.ground} 100%)`,
              }
        }
      >
        {/* the horizon, which is the one line that makes the two bands a place */}
        {!print.src && (
          <span
            className="absolute inset-x-0 top-[54%] h-px"
            style={{ background: "rgb(0 0 0 / 0.16)" }}
          />
        )}
        {/* the sheen on the paper, so a print reads as a surface catching light */}
        <span
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(114deg, rgb(255 255 255 / 0.22) 0%, transparent 34%, transparent 72%, rgb(0 0 0 / 0.12) 100%)",
          }}
        />
      </span>
    </span>
  );
}
