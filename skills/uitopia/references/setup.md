# Setting up UI/TOPIA in a project

Read this only when starting a project or when an install fails. For building and polishing UI, `SKILL.md` is enough.

UI/TOPIA is a set of components on **Base UI** (`@base-ui/react`), styled with Tailwind v4 and animated with Motion. They are installed into a project as source files, so the project owns the code and every project ends up with the same pattern. There are no components from shadcn/ui or any other component library: the only part of shadcn used is its registry format and CLI (`shadcn add`), as the way the files get copied in.

- Registry: `https://uitopia.vercel.app/r/{name}.json`, namespace `@uitopia`
- Source of truth: `registry/{ui,hooks,lib,components}` in the UI/TOPIA repo
- Docs: https://uitopia.vercel.app/docs

## Install only what the project needs

Ask the user which components they want, or take them from what they asked for (a settings page needs a few components, a landing page needs others), and install those by name. Do not install the whole `@uitopia/ui` set unless the user asks for everything. The full list is in [components.md](components.md).

## Steps

1. Next.js + Tailwind v4 (`create-next-app`, or an existing app).
2. Create `components.json` by hand. **Do not run `shadcn init`**: it adds a stock shadcn `button.tsx`, a `lib/utils.ts` and shadcn's own CSS imports, none of which UI/TOPIA uses. Point `tailwind.css` at the project's global CSS file (`app/globals.css`, or `src/app/globals.css` with a `src/` directory) and keep the aliases matching the project's `@/*` import alias:
   ```json
   {
     "$schema": "https://ui.shadcn.com/schema.json",
     "style": "default",
     "rsc": true,
     "tsx": true,
     "tailwind": {
       "config": "",
       "css": "app/globals.css",
       "baseColor": "zinc",
       "cssVariables": true
     },
     "aliases": {
       "components": "@/components",
       "utils": "@/lib/utils",
       "ui": "@/components/ui",
       "lib": "@/lib",
       "hooks": "@/hooks"
     },
     "iconLibrary": "lucide",
     "registries": { "@uitopia": "https://uitopia.vercel.app/r/{name}.json" }
   }
   ```
   A project that already has a `components.json` keeps it: merge the `registries` key into the existing top-level object and do not replace the file. If it already has stock shadcn components, adding a UI/TOPIA component with the same name asks before overwriting; pass `--overwrite` when the user wants the UI/TOPIA version.
3. Install the theme once, then the components by name:
   ```bash
   bunx shadcn@latest add @uitopia/theme            # design tokens: colour, radius, easing, dark mode
   bunx shadcn@latest add @uitopia/button           # then only what is needed
   bunx shadcn@latest add @uitopia/dialog @uitopia/field
   ```
   `@uitopia/ui` installs the theme and the whole Base set (not `sidebar`, which is added on its own); use it only when the user asks for all of it. It is the one-command way to get the whole set: do not use `shadcn add --all`, which installs shadcn's own default components and ignores the `@uitopia` registry.
4. Components import `cn` from the `cn` npm package, which the CLI installs as a dependency. The components do not need a `lib/utils.ts`, so installing them never overwrites yours. The package needs Node.js 22 or newer, so the project should run on Node 22+.
5. Fonts are app-level, not in the registry, and the theme defines no font tokens. Load Inter and Geist Mono with `next/font` using `variable: "--font-inter"` and `variable: "--font-geist-mono"`, then map them in the global CSS (or use the project's own fonts):
   ```css
   @theme inline {
     --font-sans: var(--font-inter);
     --font-mono: var(--font-geist-mono);
   }
   ```
6. Dark mode is the `.dark` class on `<html>` (for example `next-themes` with `attribute="class"`).
7. Verify: `bunx tsc --noEmit` and the production build.

## Motion pieces

Crafted motion interactions are not part of the Base set and are not installed during setup. Do not suggest or name specific ones. If the user wants that kind of interaction, point them to https://uitopia.vercel.app/docs/motion to browse and choose. Install a piece only when they pick one, the same way as any other component (step 3). When the user names one, look up its exact name in https://uitopia.vercel.app/r/registry.json (the `registry:ui` items whose `categories` include `motion`; the `registry:component` demos are docs only) or on its docs page; do not guess a name.

If an install fails, read the CLI error before retrying. An import error such as a missing `@/components/menu` means the registry item is wrong, not the project; report it.
