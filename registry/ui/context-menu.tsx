"use client";

import { ContextMenu as ContextMenuPrimitive } from "@base-ui/react/context-menu";
import type { Menu as MenuPrimitive } from "@base-ui/react/menu";

import { cn } from "@/lib/utils";
import {
  MenuCheckboxItem,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
} from "@/registry/ui/menu";

// The items, checkboxes, radios and submenus are the same parts as in a
// dropdown menu, so they come from there. The root, the trigger area and the
// pointer-anchored positioner are specific to a context menu, so the popup
// surface is repeated below (as popover.tsx does) with that positioner.
// Imported then re-exported, not `export ... from`: the shadcn CLI rewrites
// the `@/registry/ui/*` alias in imports only.
export {
  MenuCheckboxItem as ContextMenuCheckboxItem,
  MenuGroup as ContextMenuGroup,
  MenuGroupLabel as ContextMenuLabel,
  MenuItem as ContextMenuItem,
  MenuRadioGroup as ContextMenuRadioGroup,
  MenuRadioItem as ContextMenuRadioItem,
  MenuSeparator as ContextMenuSeparator,
  MenuShortcut as ContextMenuShortcut,
  MenuSub as ContextMenuSub,
  MenuSubPopup as ContextMenuSubPopup,
  MenuSubTrigger as ContextMenuSubTrigger,
};

const ContextMenu = ContextMenuPrimitive.Root;

// The area that listens for a right click, or a long press on touch.
function ContextMenuTrigger({
  className,
  ...props
}: ContextMenuPrimitive.Trigger.Props) {
  return (
    <ContextMenuPrimitive.Trigger
      data-slot="context-menu-trigger"
      className={cn("select-none", className)}
      {...props}
    />
  );
}

function ContextMenuPopup({ className, ...props }: MenuPrimitive.Popup.Props) {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Positioner
        data-slot="context-menu-positioner"
        className="z-50"
      >
        <span className="relative flex origin-(--transform-origin) rounded-lg border bg-popover bg-clip-padding shadow-lg transition-[scale,opacity] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] has-data-starting-style:scale-98 has-data-starting-style:opacity-0 dark:bg-clip-border dark:before:shadow-[0_-1px_--theme(--color-white/8%)]">
          <ContextMenuPrimitive.Popup
            data-slot="context-menu-popup"
            className={cn(
              "max-h-(--available-height) min-w-40 overflow-y-auto p-1",
              className,
            )}
            {...props}
          />
        </span>
      </ContextMenuPrimitive.Positioner>
    </ContextMenuPrimitive.Portal>
  );
}

export { ContextMenu, ContextMenuPopup, ContextMenuTrigger };
