import { Young_Serif } from "next/font/google";

/** The landing's wordmark: a heavy display serif with ball terminals. Declared here, not in lib/fonts, so only the landing loads it. */
export const youngSerif = Young_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-young-serif",
  display: "swap",
});
