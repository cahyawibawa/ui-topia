# Setting up UI/TOPIA in a project

Read this only when starting a project or when an install fails. For building and polishing UI, `SKILL.md` is enough.

UI/TOPIA is a set of components on **Base UI** (`@base-ui/react`), styled with Tailwind v4 and animated with Motion. They are installed into a project as source files, so the project owns the code and every project ends up with the same pattern. There are no components from shadcn/ui or any other component library: the only part of shadcn used is its registry format and CLI, as the way the files get copied in.

- Registry: `https://uitopia.vercel.app/r/{name}.json`, namespace `@uitopia`
- Source of truth: `registry/{ui,hooks,lib,components}` in the UI/TOPIA repo
- Docs: https://uitopia.vercel.app/docs

## Steps

1. Next.js + Tailwind v4 (`create-next-app`, or an existing app). A fresh app has no `components.json`: run `bunx shadcn@latest init` to create it (this also creates `lib/utils.ts`, see step 4). An existing project that already has one can skip `init`, but it still needs `lib/utils.ts` exporting `cn`: the components import it from `@/lib/utils`, and `@uitopia/ui` does not install it. If the project has none, run `bunx shadcn@latest add @uitopia/utils` before adding components.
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
4. A few items (for example `sidebar` and `card-stack`) list `@uitopia/utils` as a dependency. If the project already has `lib/utils.ts` (it ran `shadcn init`), the CLI stops at an overwrite prompt for those that `--yes` does not answer. Compare it with the registry's `cn`, then pass `--overwrite`.
5. Fonts are app-level, not in the registry: load Inter and Geist Mono with `next/font` and expose `--font-inter` / `--font-geist-mono`, or point `--font-sans` / `--font-mono` at the project's own.
6. Dark mode is the `.dark` class on `<html>` (for example `next-themes` with `attribute="class"`).
7. Verify: `bunx tsc --noEmit` and the production build.

If an install fails, read the CLI error before retrying. An import error such as a missing `@/components/menu` means the registry item is wrong, not the project; report it.
