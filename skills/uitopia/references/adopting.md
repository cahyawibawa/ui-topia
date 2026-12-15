# Adopting UI/TOPIA in another project

For a portfolio, a studio site or a product. The goal is the same look and feel everywhere with the least copying.

## 1. Set up once

Follow "Set up a project" in `SKILL.md`. Then add a short `DESIGN.md` at the project root so later sessions start with the context:

```md
# Design notes
- Design system: UI/TOPIA (`@uitopia` registry). Skill: uitopia.
- Brand overrides: <what changed in :root / .dark, and why>
- Fonts: <font vars and where they are loaded>
- Components installed: <list, or "see components/ui">
- Local components (not from the registry): <list and reason>
```

## 2. Build pages from installed parts

- Reach for an installed component first, then `@uitopia/<name>`, then a new local component.
- Compose, don't fork: pass `className`, use the `render` prop, or wrap the component. Editing an installed file makes updates harder.
- A local component that is generally useful belongs back in UI/TOPIA.
- Marketing pages can use Motion pieces; keep product screens to the Base set so they stay quiet.

## 3. Keep it consistent

- Colours, radius and easing come from tokens (`references/tokens.md`), never hard-coded values.
- Use `Field`, `Label` and `Input` for forms; do not hand-roll inputs.
- Headings and body text use `--font-sans`; code uses `--font-mono`.
- Keep both light and dark working. Check each page in both.

## 4. Pull updates

Installed components are source files in the project. To update one:

1. Commit the project first.
2. `bunx shadcn@latest add @uitopia/<name> --overwrite`
3. Review `git diff`; re-apply any local edit you intended to keep.

If the theme changed, re-run `bunx shadcn@latest add @uitopia/theme --overwrite`. That rewrites the tokens in `globals.css`, so re-apply your brand overrides in `:root` / `.dark` afterwards (they must stay after the theme's) and check `git diff` first.

## 5. When something is missing or broken

- Missing component: build it locally in the same style (see `SKILL.md` rules), note it in `DESIGN.md`.
- Install error such as a missing `@/components/<name>` path: the registry item is at fault. Install the dependency by name, and report it in the UI/TOPIA repo (`bun run smoke:install` reproduces install problems).
