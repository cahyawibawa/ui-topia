"use client";

import type { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Menubar as MenubarPrimitive } from "@base-ui/react/menubar";

import { cn } from "@/lib/utils";
import {
  Menu,
  MenuCheckboxItem,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "@/registry/ui/menu";

// The menus inside a menubar are ordinary menus, so the root, items, checkboxes,
// radios and submenus come from there. Only the bar, its triggers and the
// popup alignment are specific to a menubar. Imported then re-exported, not
// `export ... from`: the shadcn CLI rewrites the `@/registry/ui/*` alias in
// imports only.
export {
  Menu as MenubarMenu,
  MenuCheckboxItem as MenubarCheckboxItem,
  MenuGroup as MenubarGroup,
  MenuGroupLabel as MenubarLabel,
  MenuItem as MenubarItem,
  MenuRadioGroup as MenubarRadioGroup,
  MenuRadioItem as MenubarRadioItem,
  MenuSeparator as MenubarSeparator,
  MenuShortcut as MenubarShortcut,
  MenuSub as MenubarSub,
  MenuSubPopup as MenubarSubPopup,
  MenuSubTrigger as MenubarSubTrigger,
};

function Menubar({ className, ...props }: MenubarPrimitive.Props) {
  return (
    <MenubarPrimitive
      data-slot="menubar"
      className={cn(
        "flex w-fit items-center gap-1 rounded-lg border bg-background p-1 shadow-xs",
        className,
      )}
      {...props}
    />
  );
}

function MenubarTrigger({ className, ...props }: MenuPrimitive.Trigger.Props) {
  return (
    <MenuTrigger
      data-slot="menubar-trigger"
      className={cn(
        // The bar is rounded-lg with a 1px border and p-1, so its triggers take that radius minus both.
        "relative inline-flex cursor-default select-none items-center justify-center rounded-[calc(var(--radius-lg)-0.3125rem)] px-2.5 py-1 font-medium text-sm outline-none transition-[color,background-color,box-shadow] duration-150 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-disabled:pointer-events-none data-popup-open:bg-accent data-disabled:opacity-64",
        className,
      )}
      {...props}
    />
  );
}

function MenubarContent({
  align = "start",
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof MenuPopup>) {
  return (
    <MenuPopup
      data-slot="menubar-content"
      align={align}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

export { Menubar, MenubarContent, MenubarTrigger };
