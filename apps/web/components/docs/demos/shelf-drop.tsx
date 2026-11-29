"use client";

import ShelfDrop from "@/registry/ui/shelf-drop";

/** The component draws its own stage and hint. */
export function ShelfDropDemo() {
  return (
    <figure className="not-prose my-8" data-preview-target="shelf-drop">
      <ShelfDrop />
    </figure>
  );
}
