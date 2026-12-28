import { Caveat } from "next/font/google";

/** The sticky note's handwriting. Declared here so only the board loads it. */
export const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
});
