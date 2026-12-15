---
name: uitopia
description: Builds and extends interfaces with the UI/TOPIA design system (Base UI + Tailwind v4 + Motion, shipped as the `@uitopia` shadcn registry). Use when starting or working on a site or app that should share this design system (portfolio, studio, product), when asked to add a UI/TOPIA component, set up the `@uitopia` registry, apply its theme tokens or dark mode, or build a new component in its style. Use before writing a button, dialog, menu, form field, tabs or any other common component from scratch.
---

# UI/TOPIA

A curated component library on **Base UI** (`@base-ui/react`), styled with Tailwind v4 and animated with Motion. It is installed into a project as source through a shadcn registry, so the project owns the code and the design stays the same everywhere.

- Registry: `https://uitopia.vercel.app/r/{name}.json`, namespace `@uitopia`
- Source of truth: `registry/{ui,hooks,lib,components}` in the UI/TOPIA repo
- Docs: https://uitopia.vercel.app/docs

## Before writing any component

1. Check [references/components.md](references/components.md). If a component exists, install it; do not rebuild it.
2. If it does not exist, build it in the style below and keep it small enough to contribute back.
3. Brand changes (colour, radius, font) go in the project's CSS variables. Never fork a component to restyle it.

## Set up a project

1. Next.js + Tailwind v4 (`create-next-app`, or an existing app). A fresh app has no `components.json`: run `bunx shadcn@latest init` to create it (this also creates `lib/utils.ts`, see step 4). An existing shadcn project already has one.
2. In `components.json`, merge the `registries` key into the existing top-level object. Do not replace the file:
   ```jsonc
   {
     // ...existing keys stay as they are
     "registries": { "@uitopia": "https://uitopia.vercel.app/r/{name}.json" }
   }
   ```
3. Install the theme and what you need. Pick what fits; these are alternatives, not a sequence (`ui` already includes the theme and the Base components, except `sidebar`, which you add on its own):
   ```bash
   bunx shadcn@latest add @uitopia/ui             # theme + the Base set (not sidebar)
   bunx shadcn@latest add @uitopia/theme          # tokens only
   bunx shadcn@latest add @uitopia/dialog         # or just the components you need
   # Motion pieces are never in `ui`; add the ones you want on top:
   bunx shadcn@latest add @uitopia/card-stack
   ```
4. If the project already has `lib/utils.ts` (it ran `shadcn init`), the CLI stops at an overwrite prompt that `--yes` does not answer. Compare it with the registry's `cn`, then pass `--overwrite`.
5. Fonts are app-level, not in the registry: load Inter and Geist Mono with `next/font` and expose `--font-inter` / `--font-geist-mono`, or point `--font-sans` / `--font-mono` at the project's own.
6. Dark mode is the `.dark` class on `<html>` (for example `next-themes` with `attribute="class"`).
7. Verify: `bunx tsc --noEmit` and the production build.

If an install fails, read the CLI error before retrying. An import error such as a missing `@/components/menu` means the registry item is wrong, not the project; report it.

## Rules every component follows

- **Base UI only.** Never Radix. Use `useRender` / `mergeProps` for polymorphic rendering (`render` prop).
- **`cva` + `cn`.** Variants in a `cva` map with `defaultVariants`; classes merged through `cn` from `@/lib/utils`. Model on `registry/ui/button.tsx`.
- **State from data attributes**, not JS-driven classes: `data-pressed`, `data-open`, `data-starting-style`, `data-ending-style`.
- **Touch targets:** `pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11` on small controls.
- **Hover only on hover devices:** gate with `@media (hover: hover) and (pointer: fine)`.
- **Tailwind classes sorted** the way Biome's `useSortedClasses` expects; run `biome check --fix`.
- **`data-slot`** on the root so consumers can target it.
- **Import other registry items with `import`, never `export ... from "@/registry/..."`** (the CLI rewrites the alias in imports only).

## Motion rules

Full detail in [references/motion.md](references/motion.md). The short version:

- Animate `transform` and `opacity`; keep UI under 300ms (modals, drawers and sheets may take 200-500ms); `ease-out` for enter/exit, never `ease-in`.
- Never start from `scale(0)`; start at `0.95` with `opacity: 0`.
- Popovers scale from their trigger (`transform-origin: var(--transform-origin)`); modals stay centred.
- Press feedback `scale(0.97)`; honour `prefers-reduced-motion`.
- Do not animate things people do hundreds of times a day (keyboard-triggered, command palettes).

## Tokens

Colour, radius, easing and shadow recipes: [references/tokens.md](references/tokens.md).

## Applying it to another project

Per-project notes, how to extend rather than fork, and how to pull updates: [references/adopting.md](references/adopting.md).

## Contributing a new component back

Follow the UI/TOPIA repo's `CONTRIBUTING.md` (areas: Base, Motion, Vault). Base flow: source in `registry/ui/<name>.tsx`, item in `registry.json`, examples in `registry/components/`, docs in `content/docs/ui/components/<name>.mdx`, then `bun run registry:build`, `bun run check:registry` and `bun run smoke:install`.
