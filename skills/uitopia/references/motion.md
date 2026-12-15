# Motion

Two kinds of motion live here. Base components have small, quiet transitions. Motion pieces (`card-stack`, `dynamic-island`, the kinetic type set such as `roll-type` and so on) are showpieces, installed one at a time and never part of the `ui` umbrella. (`stack` is a plain layout component, not a Motion piece.)

## Should it animate?

| How often people see it | Decision |
| --- | --- |
| Hundreds of times a day (keyboard shortcuts, command palette) | No animation |
| Tens of times (hover, list navigation) | Remove or keep very small |
| Occasional (modal, drawer, toast) | Standard animation |
| Rare (onboarding, celebration) | Can add delight |

Every animation needs a reason: spatial consistency, state change, feedback, or avoiding a jarring jump. "It looks cool" is not enough for something seen often.

## Rules

- Animate `transform` and `opacity`. Avoid `width`, `height`, `margin`, `padding`.
- Under 300ms for UI. `ease-out` (see `ease-out-strong`) for enter and exit; never `ease-in`.
- Never `transition: all`. Name the properties.
- Start from `scale(0.95)` with `opacity: 0`, never `scale(0)`.
- Popovers, menus, tooltips: `transform-origin: var(--transform-origin)` so they grow from the trigger. Modals stay centred.
- Press feedback: `scale(0.96)` to `scale(0.98)` on `:active`, nearer `0.98` on wide elements (at `0.96` a full-width box pulls each edge in by about 14px), never below `0.95`.
- Prefer CSS transitions to keyframes for anything that can retrigger quickly (they retarget instead of restarting). Base UI exposes `data-starting-style` and `data-ending-style` for enter and exit.
- Stagger lists 30-80ms apart, and never block interaction during it.
- Tooltips: a delay first, then instant for neighbours (`data-instant`).
- Blur (`filter: blur(2px)`, under 20px) can hide an imperfect crossfade.
- Honour `prefers-reduced-motion`: drop movement, keep gentle opacity or colour changes.

## Motion pieces (the `motion` library)

- Folder `registry/ui/<name>/` with `index.tsx` plus helpers, or a single file. Dependencies come from each item's registry JSON: most pieces use the `motion` package, while the kinetic type pieces (`roll-type`, `shutter-type`, `smear-type`, `stack-type`, `warp-type`) need only `react` and `@uitopia/use-pause`.
- Write DOM values inside the animation loop instead of re-rendering React per frame.
- Springs for drag and anything interruptible (`{ type: "spring", duration: 0.5, bounce: 0.2 }`; keep bounce under 0.3). Use CSS for predetermined motion; under main-thread load Motion's `x` / `y` shorthands drop frames, so use a `transform` string when it matters.
- Pause work when off screen (`use-pause` hook).
- Credit the maker when adapting someone's work, and only reuse what they have said you may.
- Each piece ships a demo, a tour and preview covers in the UI/TOPIA repo; see `CONTRIBUTING.md`.
