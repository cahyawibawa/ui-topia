"use client";

import ForecastList from "@/registry/ui/forecast-list";

/** The component draws its own stage and hint. */
export function ForecastListDemo() {
  return (
    <figure className="not-prose my-8" data-preview-target="forecast-list">
      <ForecastList />
    </figure>
  );
}
