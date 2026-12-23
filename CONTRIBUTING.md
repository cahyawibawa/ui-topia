# Contributing to UI/TOPIA

Thanks for your interest in **ui/topia**.
This guide covers how the project is laid out, which of its three areas a new piece belongs in, and the steps to add one.

Questions are welcome: [@kyuotaka](https://twitter.com/kyuotaka).

---

## About the repository

A single **Next.js** app (no monorepo, no workspaces) with **[bun](https://bun.sh/)** for development.

Components are distributed through a **shadcn registry**. The source lives in `registry/`, every distributable item is declared in `registry.json`, and `bun x shadcn build` turns that into the public JSON in `public/r/`. That is what `shadcn add @uitopia/<name>` downloads. The same files also power the docs site, so there is one source for both.

All components are **ESM-only**. Base components are built on **Base UI** (`@base-ui/react`): don't reach for Radix primitives. Motion pieces use Base UI only where they wrap a primitive, and otherwise depend on `motion` or plain React.

## Which area does it belong in?

The site has three areas, and where a piece goes depends on what it is for. Decide this first, because the files, the docs and the checks differ.

| Area       | What it is                                                                | Where it lives                                                           |
| ---------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Base**   | A plain, accessible component built on a Base UI primitive, with polish.  | `registry/ui/<name>.tsx` · docs in `content/docs/ui/components/`         |
| **Motion** | A piece defined by its movement and feedback. Not a primitive.            | `registry/ui/<name>/` · docs in `content/docs/motion/{components,type}/` |
| **Vault**  | A note about how something is made, with small demos. Not installable.    | `content/docs/vault/<section>/<name>.mdx`                                |

A quick way to choose:

- **Is there a Base UI primitive underneath, and would people reach for it as a building block?** It's **Base**. Button, Dialog, Select, Tabs.
- **Is the point of it how it moves or responds?** A peeling sticker, a morphing toolbar, text that rolls in. It's **Motion**, even if it wraps a primitive.
- **Is it something you learned that you want to explain, rather than ship as code to copy?** It's **Vault**.
- A Motion piece can be built from Base components. A Base component should not depend on a Motion piece.

If you're unsure, open an issue before writing code.

## Structure

```
├── app                    Next.js routes (site, docs, registry endpoints)
├── components
│   └── docs               docs UI: demo player, previews, demos/, nav
├── content
│   └── docs
│       ├── ui             Base docs
│       ├── motion         Motion docs (components/ and type/)
│       └── vault          Vault notes (color, craft, layout, typography)
├── lib                    docs helpers (docs.ts, makers.ts, registry.ts)
├── public
│   ├── previews           Motion cover clips (mp4 + webp, light and dark)
│   └── r                  built registry JSON (git-tracked)
├── registry
│   ├── ui                 Base files and Motion folders
│   ├── components         registry:example demos (mostly Base)
│   ├── hooks
│   └── lib
├── registry.json          the registry manifest
└── scripts                record-previews.mjs
```

## Development

1. **Fork** [the repository](https://github.com/cahyawibawa/ui-topia/fork) and clone your fork.

   ```bash
   git clone https://github.com/<YOUR_USERNAME>/ui-topia.git
   cd ui-topia
   ```

2. **Create a branch.**

   ```bash
   git checkout -b my-new-branch
   ```

3. **Install and run.**

   ```bash
   bun i
   bun run dev
   ```

   Set `NEXT_PUBLIC_APP_URL` (for example `http://localhost:3000`) if a build asks for it. The sitemap needs it.

---

## Adding a Base component

Follow `registry/ui/button.tsx` for the pattern.

1. **Write the component** in `registry/ui/<name>.tsx`.
   - Wrap a Base UI primitive from `@base-ui/react/*`.
   - Variants with `class-variance-authority` and a `defaultVariants` block. Merge classes with `cn` from the `cn` package (`import { cn } from "cn"`), never from `@/lib/utils`, so the item installs without a `lib/utils.ts`.
   - Style state with data attributes (`data-pressed`, `data-open`) rather than JS-driven conditional classes.
   - Use `useRender` and `mergeProps` when the component should be polymorphic.
   - Add the `pointer-coarse:after:*` padding so touch targets stay large.

2. **Register it** in `registry.json` as a `registry:ui` item with `"dependencies": ["@base-ui/react"]` and the file path. Add it to the `registryDependencies` of the umbrella `"ui"` item so `shadcn add @uitopia/ui` includes it.

3. **Add examples** as `registry:example` items. Each one is a default-exported component in `registry/components/<name>-<variant>.tsx`.

   ```json
   {
     "name": "accordion-demo",
     "description": "Basic accordion",
     "type": "registry:example",
     "registryDependencies": ["@uitopia/accordion"],
     "files": [
       {
         "path": "registry/components/accordion-demo.tsx",
         "type": "registry:example"
       }
     ],
     "categories": ["accordion"]
   }
   ```

4. **Write the docs** in `content/docs/ui/components/<name>.mdx`. Copy a sibling page: a `<ComponentPreview name="<name>-demo" />`, the install tabs, usage and the props.

## Adding a Motion piece

A Motion piece is a folder when its logic is split from the markup (`registry/ui/<name>/`), or a single file for a small one (`registry/ui/card-stack.tsx`). Start with a file and move to a folder when it grows helpers.

1. **Write the piece** in `registry/ui/<name>/` (or `registry/ui/<name>.tsx`): `index.tsx` for the component, plus helpers (`engine.ts`, `params.ts`, `peel.ts`). Respect `prefers-reduced-motion` and say in the docs what it changes. Prefer writing straight to the DOM in an animation loop over rendering per frame.

2. **Register it** as a `registry:ui` item listing every file of the piece. Set `"dependencies": ["motion", "react"]` (only what it uses), a `title`, a one-sentence `description`, and `"categories": ["motion", "react"]`. Text pieces also get `"type"` in categories. Don't add it to the `"ui"` umbrella: that is Base only. Depend on shared helpers with `registryDependencies` (for example the `utils` item).

3. **Credit the source.** If it is adapted from someone else's work:
   - Only reuse work you have **permission** to use. Keep the permission and the credit visible. Public code is not the same as licensed code.
   - Put a header comment at the top of every adapted file: `Adapted from <piece> on <author>'s site (<link>), used with their permission.`
   - Add the author to `lib/makers.ts` and set `maker: <key>` in the docs frontmatter. The page then shows who made it.
   - Don't ship real brand logos or trademarks in the demo content. The registry is public and gets copied into other projects. Use original artwork, or public-domain images with a credit.

4. **Write the docs** in `content/docs/motion/components/<name>.mdx`, or `content/docs/motion/type/` for text effects. Frontmatter: `title`, `description`, `order`, `publishedAt`, and `maker` if it isn't yours. Add `new: true` while it is fresh. Follow a sibling page: demo first, then a short description of what it does, a **How it works** list, then installation.

5. **Wire up the demo.**
   - Create `components/docs/demos/<name>.tsx` exporting `<Name>Demo`.
   - Register it in `components/mdx-components.tsx` so the MDX can use it.
   - Wrap it in `DemoPlayer` and add a tour in `components/docs/demo-scripts.ts`. The tour is the Play button on the page, and it should press every kind of control the piece has.
   - **Make the feel tunable** when it has numbers worth playing with (springs, timings, thresholds, amounts). Expose them as a `tuning` prop with exported defaults, as `photo-stack` does, or as plain props if they already are (`card-stack`), and give the demo a panel with `useTuning` and `TunableDemo` from `components/docs/tunable-demo.tsx`: one knob per number with a one-line `hint`, and `"props"` as the last argument when Copy props should give separate props instead of a `tuning` object. A control that belongs to the demo and not the component (a card count) takes `omit: true`, so Copy props leaves it out. DialKit is for the docs only: nothing under `registry/` imports it. Leave it out for a piece with nothing to tune.

6. **Record the covers.** The Motion index plays a clip per piece, in light and dark: `public/previews/<slug>.{mp4,webp}` and `<slug>-dark.{mp4,webp}`. With `bun run dev` running, `bun run previews <slug>` records the light pair (needs Chrome, `ffmpeg` and `cwebp`). The `-dark` pair is optional and is recorded the same way with the dark theme on; the card falls back to the light clip when it is missing. Check that the crop is centred, no stage edge or cursor shows, and the poster is a settled frame, not mid-transition.

## Adding a Vault note

Vault notes are for thinking, not for copying. They don't add a registry item and aren't installed.

1. **Pick a section**: `color`, `craft`, `layout` or `typography`. A new section is just a new folder under `content/docs/vault/`.
2. **Write** `content/docs/vault/<section>/<name>.mdx` with `title`, `description` and `order`. Keep it first-person and short: one idea per note, what you learned and why. Set `status: draft` to keep it off the site until it's ready.
3. **Demos** for a note are small and live in `components/docs/demos/`, registered in `components/mdx-components.tsx` like a Motion demo. If the idea is better shown than written, show it.
4. Link to the Base or Motion component it is about, rather than repeating it.

---

## Staying in step with Base UI and shadcn

Base components are built on Base UI, either a primitive or its `useRender` and `mergeProps` helpers, so Base UI is the upstream we follow. shadcn/ui is a reference, not a source: we read how it composes and names things, and we build our own look. Never copy its markup or classes.

- **Dependabot** opens one weekly PR for `@base-ui/*` and `shadcn`, one for the framework (Next, React, Tailwind), and one for other minor and patch bumps.
- **`bun run check:upstream`** (also a CI step) compares the primitives Base UI exports with what `registry/` wraps. Each one is wrapped, or listed under `planned` or `skipped` (with a reason) in `upstream.json`. A new primitive in a bump fails the check until someone decides.
- **A new Base UI minor** also fails the check until you read the [release notes](https://github.com/mui/base-ui/releases), look for APIs we should adopt or behaviour our wrappers depend on, and set `baseUi.reviewed` in `upstream.json`. Patch releases need nothing.
- **For shadcn**, skim its [changelog](https://ui.shadcn.com/docs/changelog) now and then for composition or API ideas worth bringing over in our own style. There is nothing to merge and nothing to sync.
- When you wrap a `planned` primitive, delete its entry from `upstream.json` in the same PR. The check tells you if you forget.

## Before you open a PR

CI runs these, so run them first:

```bash
bun run check              # biome check --fix . (format, imports, sorted Tailwind classes)
bun x shadcn build         # regenerate public/r, then commit the result
bun run build              # also generates .content-collections
bun run typecheck          # needs the build above
```

- **`public/r` has to match the source.** CI rebuilds it and fails if it differs, so commit the regenerated JSON with your change.
- Tailwind class order is an enforced Biome rule. `bun run check` fixes it for you.
- There is no test runner. Open the page and use the piece with a mouse, a touch device or devtools touch emulation, and the keyboard.
- For Motion, check `prefers-reduced-motion` and both themes.
- For UI changes, a short screen recording in the PR helps a lot.

## Commit convention

`category(scope or module): message`, with one of these categories:

- `feat`: new code or new features
- `fix`: a bug fix (reference the issue if there is one)
- `refactor`: a code change that is neither a fix nor a feature
- `docs`: documentation, including the docs site content
- `build`: the build or dependencies
- `test`: adding or changing tests
- `ci`: CI configuration
- `chore`: anything else

Example: `feat(components): add new button component`

See [conventionalcommits.org](https://www.conventionalcommits.org/) for the full specification.

---

Thank you for contributing to ui/topia.
