"use client";

import PhotoStack from "@/registry/ui/photo-stack";

/** The component draws its own stage and hint. */
export function PhotoStackDemo() {
  return (
    <figure className="not-prose my-8" data-preview-target="photo-stack">
      <PhotoStack />
    </figure>
  );
}
