"use client";

import { NavigationMenu as NavigationMenuPrimitive } from "@base-ui/react/navigation-menu";
import { cva, type VariantProps } from "class-variance-authority";
import { ChevronDownIcon } from "lucide-react";

import { cn } from "@/lib/utils";

// The bar buttons and bar links look the same, so they share one recipe.
const barItem =
  "relative inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-transparent px-[calc(--spacing(3)-1px)] py-[calc(--spacing(1.5)-1px)] font-medium text-sm outline-none transition-[color,background-color,box-shadow] duration-150 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-disabled:pointer-events-none data-disabled:opacity-64 pointer-coarse:after:absolute pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-full";

const navigationMenuLinkVariants = cva("", {
  variants: {
    variant: {
      // Inside a panel: sits in a p-1.5 popup with a 1px border, so its radius is the popup's minus both.
      item: "flex flex-col gap-0.5 rounded-[calc(var(--radius-xl)-0.4375rem)] p-2 text-sm outline-none transition-[background-color,box-shadow] duration-150 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-active:bg-accent/50",
      // In the bar, next to the triggers.
      bar: [barItem, "data-active:bg-accent/50"],
    },
  },
  defaultVariants: {
    variant: "item",
  },
});

function NavigationMenu({
  className,
  children,
  align = "center",
  sideOffset = 8,
  ...props
}: NavigationMenuPrimitive.Root.Props & {
  align?: NavigationMenuPrimitive.Positioner.Props["align"];
  sideOffset?: NavigationMenuPrimitive.Positioner.Props["sideOffset"];
}) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      className={cn("relative flex max-w-max flex-1 justify-center", className)}
      {...props}
    >
      {children}
      {/* One popup is shared by every item, so it can move and resize between them. */}
      <NavigationMenuPrimitive.Portal>
        <NavigationMenuPrimitive.Positioner
          data-slot="navigation-menu-positioner"
          align={align}
          sideOffset={sideOffset}
          collisionPadding={16}
          className="before:-top-3 data-[side=top]:before:-bottom-3 z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom] duration-(--duration) ease-(--ease) [--duration:250ms] [--ease:cubic-bezier(0.23,1,0.32,1)] before:absolute before:inset-x-0 before:h-3 data-instant:transition-none data-[side=top]:before:top-auto motion-reduce:transition-none"
        >
          <NavigationMenuPrimitive.Popup
            data-slot="navigation-menu-popup"
            className="relative h-(--popup-height) w-(--popup-width) origin-(--transform-origin) rounded-xl border bg-popover bg-clip-padding text-popover-foreground shadow-lg outline-none transition-[opacity,scale,width,height] duration-(--duration) ease-(--ease) before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:scale-97 data-starting-style:scale-97 data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-150 motion-reduce:transition-[opacity] motion-reduce:data-ending-style:scale-100 motion-reduce:data-starting-style:scale-100 dark:bg-clip-border dark:before:shadow-[0_-1px_--theme(--color-white/8%)]"
          >
            <NavigationMenuPrimitive.Viewport
              data-slot="navigation-menu-viewport"
              className="relative size-full overflow-hidden rounded-[calc(var(--radius-xl)-1px)]"
            />
          </NavigationMenuPrimitive.Popup>
        </NavigationMenuPrimitive.Positioner>
      </NavigationMenuPrimitive.Portal>
    </NavigationMenuPrimitive.Root>
  );
}

function NavigationMenuList({
  className,
  ...props
}: NavigationMenuPrimitive.List.Props) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn("flex list-none items-center gap-1", className)}
      {...props}
    />
  );
}

function NavigationMenuItem({
  className,
  ...props
}: NavigationMenuPrimitive.Item.Props) {
  return (
    <NavigationMenuPrimitive.Item
      data-slot="navigation-menu-item"
      className={cn("relative", className)}
      {...props}
    />
  );
}

function NavigationMenuTrigger({
  className,
  children,
  ...props
}: NavigationMenuPrimitive.Trigger.Props) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(barItem, "data-popup-open:bg-accent", className)}
      {...props}
    >
      {children}
      <NavigationMenuPrimitive.Icon
        data-slot="navigation-menu-icon"
        className="-me-0.5 transition-[rotate] duration-200 ease-out data-popup-open:rotate-180 motion-reduce:transition-none"
      >
        <ChevronDownIcon className="size-4" />
      </NavigationMenuPrimitive.Icon>
    </NavigationMenuPrimitive.Trigger>
  );
}

function NavigationMenuContent({
  className,
  ...props
}: NavigationMenuPrimitive.Content.Props) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={cn(
        // The panel slides the way you moved between triggers; reduced motion keeps only the fade.
        "h-full w-[calc(100vw-2rem)] p-1.5 [--shift:1.25rem] sm:w-max sm:max-w-md motion-reduce:[--shift:0rem]",
        "transition-[opacity,translate] duration-(--duration) ease-(--ease) data-ending-style:opacity-0 data-starting-style:opacity-0",
        "data-[activation-direction=left]:data-starting-style:-translate-x-(--shift) data-[activation-direction=right]:data-starting-style:translate-x-(--shift)",
        "data-[activation-direction=right]:data-ending-style:-translate-x-(--shift) data-[activation-direction=left]:data-ending-style:translate-x-(--shift)",
        className,
      )}
      {...props}
    />
  );
}

function NavigationMenuLink({
  className,
  variant,
  ...props
}: NavigationMenuPrimitive.Link.Props &
  VariantProps<typeof navigationMenuLinkVariants>) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn(navigationMenuLinkVariants({ variant }), className)}
      {...props}
    />
  );
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
};
