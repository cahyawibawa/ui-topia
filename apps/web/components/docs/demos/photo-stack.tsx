"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { photoStackScript } from "@/components/docs/demo-scripts";
import PhotoStack from "@/registry/ui/photo-stack";
import { photosAt } from "@/registry/ui/photo-stack/photos";

/** The component draws its own stage and hint. The player adds a Play button that tours it. */
export function PhotoStackDemo() {
  return (
    <DemoPlayer script={photoStackScript} slug="photo-stack">
      <PhotoStack photos={photosAt("/images/photo-stack")} />
    </DemoPlayer>
  );
}
