# Tokens

All tokens come from the `@uitopia/theme` registry item, generated from `styles/globals.css` in the UI/TOPIA repo. They are CSS variables, mapped into Tailwind through `@theme inline`, so they work as utilities (`bg-primary`, `text-muted-foreground`, `rounded-lg`, `ease-out-strong`). The exception is `chart-1` .. `chart-5`, which are variables only (see below).

## Colour

oklch, neutral base, with a `-foreground` partner for every surface:

| Token | Use |
| --- | --- |
| `background` / `foreground` | page and body text |
| `card`, `popover` | raised surfaces |
| `primary` | main action; `primary-foreground` on top |
| `secondary`, `muted`, `accent` | quieter surfaces and hover fills |
| `muted-foreground` | secondary text |
| `destructive` | danger; `destructive-foreground` for text on a tint |
| `info`, `success`, `warning` | status colours, each with `-foreground` for tinted text |
| `border`, `input`, `ring` | outlines, field borders, focus ring |
| `sidebar*` | the sidebar component's own set |
| `chart-1` .. `chart-5` | data colours; no Tailwind utility, use `var(--chart-1)` (for example `fill-[var(--chart-1)]`) |

Use the semantic name, never a raw palette colour, so dark mode and re-branding work.

## Radius

`--radius` is `0.625rem`. `rounded-sm`, `-md`, `-lg`, `-xl` are `radius - 4px`, `- 2px`, `radius`, `+ 4px`. Nested corners: inner radius = outer radius minus the padding, which is why components use `rounded-[calc(var(--radius-lg)-1px)]` inside a 1px border.

## Easing

| Utility | Curve | Use |
| --- | --- | --- |
| `ease-out-strong` | `cubic-bezier(0.23, 1, 0.32, 1)` | default for enter, exit and press |
| `ease-in-out-strong` | `cubic-bezier(0.77, 0, 0.175, 1)` | things that move on screen |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | drawers and sheets |

## Duration

There are no duration tokens; use these with the easing above.

| Element | Duration |
| --- | --- |
| Press feedback | 100-160ms |
| Tooltip, small popover | 125-200ms |
| Dropdown, select | 150-250ms |
| Modal, drawer, sheet | 200-500ms |

Exit is faster than enter.

## Surface depth (bevels)

Raised controls use a 1px highlight and a faint shadow, not a heavy drop shadow:

- Light top edge on filled controls: `inset-shadow-[0_1px_--theme(--color-white/16%)]`
- Pressed: `[&:is(:active,[data-pressed])]:inset-shadow-[0_1px_--theme(--color-black/8%)]`
- Outline controls: `before:shadow-[0_1px_--theme(--color-black/4%)]` in light, `before:shadow-[0_-1px_--theme(--color-white/8%)]` in dark
- Tinted glow under filled variants: `shadow-xs shadow-primary/24`

Copy these from `registry/ui/button.tsx` rather than inventing new ones.

## Re-branding a project

Override the variables after the theme import, in the project's own CSS. Do not edit installed components.

```css
:root {
  --primary: oklch(0.55 0.2 260);
  --radius: 0.5rem;
}
.dark {
  --primary: oklch(0.75 0.15 260);
}
```

Keep contrast: check `primary` against `primary-foreground` in both modes.
