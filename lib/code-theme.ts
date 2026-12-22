import { createCssVariablesTheme } from "shiki";

/**
 * One monochrome theme for every code block. Tokens emit `var(--shiki-*)`;
 * the light/dark ladder lives in `styles/globals.css`.
 */
export const codeTheme = createCssVariablesTheme({
  name: "uitopia-mono",
  variablePrefix: "--shiki-",
  fontStyle: true,
});
