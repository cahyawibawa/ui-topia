---
name: uitopia
description: Design-engineering rules for building and polishing interfaces with the UI/TOPIA component set (Base UI + Tailwind v4 + Motion): how components are written, surface depth, concentric radii, hit areas, typography details, motion timing and easing, and the design tokens. Use when building, styling, reviewing or polishing UI in a project that uses UI/TOPIA components, when writing a new component in its style, or when setting up or adopting UI/TOPIA in a new or existing project. Use before writing a button, dialog, menu, form field or tabs from scratch.
---

# UI/TOPIA

Rules for building and polishing interfaces with UI/TOPIA. The Base components are built on Base UI primitives, and everything is installed from the `@uitopia` registry as source, so the same patterns repeat in every project. Plain layout items (such as `stack`) and the Motion pieces are separate entries and are not Base UI primitives. This skill is about how to build and polish; installing, including starting a new project, is covered in [references/setup.md](references/setup.md).

## Start from what exists

1. Check [references/components.md](references/components.md). If a component exists, use it; do not rebuild it.
2. If it does not exist, build it in the style below, small enough to contribute back.
3. Brand changes (colour, radius, font) go in the project's CSS variables. Never fork a component to restyle it.
4. Starting a new project, or an install fails? Read [references/setup.md](references/setup.md). Only then.
5. Install only the components the project needs, chosen with the user. Never the whole `ui` set unless they ask for it. For crafted motion interactions, point them to https://uitopia.vercel.app/docs/motion instead of installing motion pieces.

## Components

- **Base UI for primitives.** Never Radix or another primitive library. Use `useRender` / `mergeProps` for polymorphic rendering (the `render` prop).
- **`cva` + `cn`.** Variants in a `cva` map with `defaultVariants`; classes merged through `cn` from the `cn` package (`import { cn } from "cn"`). Model on `registry/ui/button.tsx`.
- **State from data attributes**, not JS-driven classes: `data-pressed`, `data-open`, `data-starting-style`, `data-ending-style`.
- **`data-slot`** on the root so consumers can target it.
- **Tailwind classes sorted** the way Biome's `useSortedClasses` expects; run `biome check --fix`.
- **Import other registry items with `import`, never `export ... from "@/registry/..."`** (the CLI rewrites the alias in imports only).

## Surfaces

- **Concentric radius.** Outer radius = inner radius + the padding between them. Nested rounded shapes with the same radius look off. Inside a 1px border, use `rounded-[calc(var(--radius-lg)-1px)]`.
- **Depth from shadows, not hard borders.** Layer faint, transparent shadows and 1px highlights (the bevel recipe in [references/tokens.md](references/tokens.md)); they adapt to any background where a solid border does not.
- **Align optically.** When geometric centring looks off (icons beside text, play triangles, asymmetric glyphs), nudge by eye or fix the SVG.
- **Touch targets of at least 40×40px.** Base controls stay compact for a fine pointer and get a 44px target on touch through a pseudo-element (`pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11`); other small controls need the same. Never let two hit areas overlap.
- **Hover only where hover exists:** gate with `@media (hover: hover) and (pointer: fine)`.
- **Image outlines:** a 1px outline at 10% opacity, pure black in light mode and pure white in dark. A tinted neutral picks up the surface and reads as dirt on the edge.

## Typography

- `text-wrap: balance` on headings, `text-wrap: pretty` on body text.
- `font-variant-numeric: tabular-nums` on any number that changes (timers, counters, prices in a table), so digits do not shift layout.
- `-webkit-font-smoothing: antialiased` on the root for crisper text on macOS.

## Motion

Full detail in [references/motion.md](references/motion.md). The short version:

- Animate `transform` and `opacity`; keep UI under 300ms (modals, drawers and sheets may take 200-500ms); `ease-out` for enter/exit, never `ease-in`. Name the properties, never `transition: all`.
- Never start from `scale(0)`; start at `0.95` with `opacity: 0`.
- Popovers scale from their trigger (`transform-origin: var(--transform-origin)`); modals stay centred.
- Press feedback is `scale(0.96)` to `scale(0.98)`: nearer `0.98` on wide elements, and never below `0.95`.
- Honour `prefers-reduced-motion`: drop movement, keep gentle opacity changes.
- Do not animate things people do hundreds of times a day (keyboard-triggered actions, command palettes).

## Review checklist

- [ ] Nested rounded shapes use concentric radii
- [ ] Depth comes from layered shadows, not hard borders
- [ ] Icons and glyphs are optically aligned
- [ ] Every touch control has a 40×40px target
- [ ] Changing numbers use tabular-nums
- [ ] Transitions list exact properties and stay under 300ms (overlays up to 500ms)
- [ ] Nothing animates from `scale(0)` or uses `ease-in`
- [ ] Colours, radius and easing come from tokens, not hard-coded values
- [ ] Light and dark both checked

## Tokens

Colour, radius, easing and shadow recipes: [references/tokens.md](references/tokens.md).

## Other projects and contributing

- Using UI/TOPIA in another project (a `DESIGN.md`, extending rather than forking, pulling updates): [references/adopting.md](references/adopting.md).
- Contributing a new component back: follow the UI/TOPIA repo's `CONTRIBUTING.md` (areas: Base, Motion, Vault). Base flow: source in `registry/ui/<name>.tsx`, item in `registry.json`, examples in `registry/components/`, docs in `content/docs/ui/components/<name>.mdx`, then `bun run registry:build`, `bun run check:registry` and `bun run smoke:install`.
