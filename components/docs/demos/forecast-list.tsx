"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { forecastListScript } from "@/components/docs/demo-scripts";
import ForecastList from "@/registry/ui/forecast-list";

/** The component draws its own stage and hint. The player adds a Play button that tours it. */
export function ForecastListDemo() {
  return (
    <DemoPlayer script={forecastListScript} slug="forecast-list">
      <ForecastList />
    </DemoPlayer>
  );
}
