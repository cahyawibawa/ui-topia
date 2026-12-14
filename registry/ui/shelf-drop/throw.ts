/**
 * Adapted from the shelf-drop lab on Sanyam Punia's site
 * (https://github.com/SanyamPunia/www), used with his permission.
 */

/** what a press decided: which side, how hard, and how long the fall runs */
export type Throw = {
  front: boolean;
  spin: number;
  drift: number;
  tilt: number;
  fall: number;
};

/**
 * Which way the next one goes.
 *
 * A coin gives runs, and a run of five backs reads as a rule rather than as
 * chance, which is the opposite of the thing being demonstrated. A bag holds
 * one of each side per print, shuffled, and is refilled once it empties, so the
 * two are balanced over any few presses and the order still surprises.
 */
export function createSideBag(size: number) {
  let bag: boolean[] = [];
  let last: boolean | null = null;

  return function nextSide(): boolean {
    if (bag.length === 0) {
      const sides = Array.from({ length: size }, (_, index) => index % 2 === 0);
      /* an odd count has one side to spare, and a coin decides whose it is */
      if (size % 2 === 1) sides[size - 1] = Math.random() < 0.5;
      for (let i = sides.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const a = sides[i] ?? true;
        sides[i] = sides[j] ?? true;
        sides[j] = a;
      }
      /*
       * A fresh bag must not open on the side the last one closed with, or the
       * two runs join across the seam: three at the end of one and three at the
       * start of the next is a run of six, which is the thing the bag exists to
       * prevent. It opens from the end, so the swap is on the last slot.
       */
      const first = sides[sides.length - 1];
      if (last !== null && first === last) {
        const other = sides.findIndex((side) => side !== first);
        if (other >= 0) {
          sides[sides.length - 1] = sides[other] ?? true;
          sides[other] = first ?? true;
        }
      }
      bag = sides;
    }
    const side = bag.pop() ?? true;
    last = side;
    return side;
  };
}

/**
 * Rolls a fall for one print. It is rolled once, on the press, and kept:
 * rolling it while rendering would re-roll it on every state change and the
 * card would change its mind mid-fall.
 *
 * `fromLeft` is whether the print stands in the left half of the row, which is
 * the way a knocked one goes: away from the middle.
 */
export function rollThrow(front: boolean, fromLeft: boolean): Throw {
  const away = fromLeft ? -1 : 1;
  return {
    front,
    /*
     * The in-plane spin is the small half of the tumble. The topple carries
     * the motion, and a card doing both at full rate reads as tossed: this is
     * the wobble around it.
     */
    spin: away * (16 + Math.random() * 44),
    /*
     * Enough sideways to say the card was knocked rather than released, and no
     * more. At 64 the outermost prints left through the side of the frame while
     * they were still above the ledge, which reads as sliding out.
     */
    drift: away * (12 + Math.random() * 32),
    /*
     * The topple. Negative tips the head toward the reader, since CSS rotates
     * from +Y to +Z and +Y is down the screen, so a card coming forward takes
     * the negative sign. Past ninety it is showing its back, which is most of
     * why the fall reads as an object rather than as a picture sliding down
     * the wall.
     */
    tilt: (front ? -1 : 1) * (84 + Math.random() * 76),
    /*
     * Slower than the real thing on purpose. A 400px stage at proper gravity
     * empties in about a third of a second, which is over before the lean has
     * read. This is long enough to watch the card go over and short enough
     * that it is still falling rather than floating.
     */
    fall: 0.84 + Math.random() * 0.24,
  };
}
