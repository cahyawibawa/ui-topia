"use client";

import {
  type DialConfig,
  DialRoot,
  type DialValue,
  useDialKitController,
} from "dialkit";
import "dialkit/styles.css";
import { useTheme } from "next-themes";
import { type ReactNode, useRef, useState } from "react";

/** One slider: which folder it sits in, and the range it moves over. */
export interface Knob {
  group: string;
  min: number;
  max: number;
  step: number;
}

const round = (value: number, step: number) => Math.round(value / step) * step;

/**
 * A DialKit panel for a component's tuning: one slider per knob, grouped into
 * folders, plus Randomize and Reset. The values come back in the same flat
 * shape as `defaults`, ready to pass to the component as its `tuning` prop.
 *
 * Docs only. The component never imports DialKit, so installing it does not
 * pull a dev tool into someone's project.
 */
export function useTuning<T extends { [K in keyof T]: number }>(
  name: string,
  id: string,
  defaults: T,
  knobs: { [K in keyof T]: Knob },
): T {
  const keys = Object.keys(knobs) as (keyof T & string)[];

  /* built once: DialKit registers a panel by its config, and a new object on
     every render would register it again */
  const [config] = useState<DialConfig>(() => {
    const folders: Record<
      string,
      Record<string, [number, number, number, number]>
    > = {};
    for (const key of keys) {
      const { group, min, max, step } = knobs[key];
      folders[group] ??= {};
      folders[group][key] = [defaults[key], min, max, step];
    }
    return {
      ...folders,
      randomize: { type: "action", label: "Randomize" },
      reset: { type: "action", label: "Reset" },
    };
  });

  const controller = useRef<ReturnType<typeof useDialKitController>>(null);
  const dial = useDialKitController(name, config, {
    id,
    onAction(action) {
      const ctl = controller.current;
      if (!ctl) return;
      if (action === "reset") {
        ctl.resetValues();
        return;
      }
      if (action !== "randomize") return;
      for (const key of keys) {
        const { group, min, max, step } = knobs[key];
        const value = round(min + Math.random() * (max - min), step);
        ctl.setValue(`${group}.${key}`, value as DialValue);
      }
    },
  });
  controller.current = dial;

  const values = dial.values as Record<string, Record<string, number>>;
  const out: Record<string, number> = {};
  for (const key of keys) {
    out[key] = values[knobs[key].group]?.[key] ?? defaults[key];
  }
  return out as T;
}

/**
 * The demo on the left and its tuning panel beside it. Under `lg` the panel
 * drops below, where it has the full width and thumbs can reach it.
 */
export function TunableDemo({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  return (
    <div className="not-prose my-8 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0">{children}</div>
      <aside aria-label="Tuning">
        <DialRoot
          defaultOpen
          mode="inline"
          productionEnabled
          theme={resolvedTheme === "dark" ? "dark" : "light"}
        />
      </aside>
    </div>
  );
}
