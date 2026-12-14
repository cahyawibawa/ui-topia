"use client";

import { lazy, Suspense, useState } from "react";
import { V0Button } from "@/components/v0-button";
import { cn } from "@/lib/utils";
import { Icons } from "@/registry/components/icons";
import type { ComponentLoaderProps } from "@/types/component";

const demos = new Map<string, React.LazyExoticComponent<React.ComponentType>>();

// One lazy component per demo name, so re-renders keep the same component type.
function getDemo(name: string) {
  let Demo = demos.get(name);
  if (!Demo) {
    Demo = lazy(() => import(`@/registry/components/${name}`));
    demos.set(name, Demo);
  }
  return Demo;
}

export function ComponentLoader({
  name,
  hasReTrigger = false,
  classNameComponentContainer,
  showV0Button = true,
}: ComponentLoaderProps) {
  // Bumping this remounts the demo (key) and replays the refresh icon spin.
  const [runs, setRuns] = useState(0);
  const Demo = getDemo(name);

  return (
    <>
      <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-3 p-3">
        {showV0Button && (
          <V0Button
            className="hidden md:flex"
            componentSource={`https://uitopia.vercel.app/r/${name}.json`}
            variant="icon"
          />
        )}
        {hasReTrigger && (
          <button
            aria-label="Refresh component"
            className="opacity-70 hover:opacity-100 focus-visible:opacity-100"
            onClick={() => setRuns((count) => count + 1)}
            type="button"
          >
            <Icons.refresh
              key={runs}
              className={cn(
                "h-4 w-4 will-change-transform motion-reduce:animate-none",
                runs > 0 && "animate-[refresh-spin_0.3s_ease-out]",
              )}
            />
          </button>
        )}
      </div>
      <div
        className={cn(
          "relative flex w-full items-center justify-center rounded-md",
          classNameComponentContainer,
        )}
      >
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center text-muted-foreground text-sm">
              <Icons.loader className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </div>
          }
        >
          <Demo key={runs} />
        </Suspense>
      </div>
    </>
  );
}
