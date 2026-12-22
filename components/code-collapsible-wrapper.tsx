"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/registry/ui/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible";
import { Separator } from "@/registry/ui/separator";

export function CodeCollapsibleWrapper({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Collapsible>) {
  const [isOpened, setIsOpened] = React.useState(false);

  return (
    <Collapsible
      open={isOpened}
      onOpenChange={setIsOpened}
      className={cn("group/collapsible relative", className)}
      {...props}
    >
      <CollapsiblePanel
        className="[&>figure]:!m-0 [&>figure]:!mt-0 [&>figure]:md:!mx-0 relative h-full overflow-hidden data-closed:max-h-64 data-closed:rounded-b-xl data-closed:border-border data-closed:border-b"
        keepMounted
        hidden={false}
      >
        {children}
      </CollapsiblePanel>
      {/* Bottom gradient trigger - shows when collapsed. z-10 keeps the fade above
          the code gutter's sticky line numbers (z-index 2). */}
      <CollapsibleTrigger className="absolute inset-x-0 bottom-0 z-10 flex h-20 cursor-pointer items-center justify-center rounded-b-xl bg-gradient-to-b from-transparent via-50% via-code-surface to-code-surface font-medium text-muted-foreground text-sm transition-colors hover:text-foreground group-data-open/collapsible:hidden">
        Expand
      </CollapsibleTrigger>
      {/* Collapse button - shows when expanded */}
      <CollapsibleTrigger
        render={
          <Button
            variant="ghost"
            className="absolute right-2 bottom-2 z-20 hidden h-8 text-muted-foreground opacity-70 hover:opacity-100 focus-visible:opacity-100 group-data-open/collapsible:flex"
          >
            Collapse
          </Button>
        }
      />
    </Collapsible>
  );
}
