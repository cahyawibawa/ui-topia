"use client";

import RollType from "@/registry/ui/roll-type";
import ShutterType from "@/registry/ui/shutter-type";
import SmearType from "@/registry/ui/smear-type";
import StackType from "@/registry/ui/stack-type";
import WarpType from "@/registry/ui/warp-type";

/** These effects fill their box and are drawn for 16:9, so the box fixes the ratio. */
export function StackTypeDemo() {
  return (
    <figure
      className="not-prose my-8 aspect-video overflow-hidden rounded-2xl"
      data-preview-target="stack-type"
    >
      <StackType />
    </figure>
  );
}

export function WarpTypeDemo() {
  return (
    <figure
      className="not-prose my-8 aspect-video overflow-hidden rounded-2xl"
      data-preview-target="warp-type"
    >
      <WarpType />
    </figure>
  );
}

export function SmearTypeDemo() {
  return (
    <figure
      className="not-prose mx-auto my-8 aspect-square max-w-md overflow-hidden rounded-2xl"
      data-preview-target="smear-type"
    >
      <SmearType />
    </figure>
  );
}

export function ShutterTypeDemo() {
  return (
    <figure
      className="not-prose my-8 aspect-video overflow-hidden rounded-2xl"
      data-preview-target="shutter-type"
    >
      <ShutterType />
    </figure>
  );
}

export function RollTypeDemo() {
  return (
    <figure
      className="not-prose my-8 aspect-video overflow-hidden rounded-2xl"
      data-preview-target="roll-type"
    >
      <RollType />
    </figure>
  );
}
