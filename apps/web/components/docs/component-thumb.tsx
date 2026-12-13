"use client";

import * as React from "react";

/**
 * A component's own demo, shrunk into an index card. Loaded when the card
 * nears the viewport, and inert: the thumbnail is a picture, the card is the link.
 */
export function ComponentThumb({ slug }: { slug: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(0.85);
  const [Demo, setDemo] = React.useState<React.ComponentType | null>(null);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let cancelled = false;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        watcher.disconnect();
        import(`@/registry/components/${slug}-demo`)
          .then((module) => {
            if (!cancelled) setDemo(() => module.default);
          })
          .catch(() => {
            // not every component has a demo: leave the thumbnail quiet
          });
      },
      { rootMargin: "200px" },
    );
    watcher.observe(node);
    return () => {
      cancelled = true;
      watcher.disconnect();
    };
  }, [slug]);

  // shrink to fit the card, never enlarge past a gentle 0.9
  React.useEffect(() => {
    const frame = ref.current;
    const inner = content.current;
    if (!(Demo && frame && inner)) return;
    const fit = () => {
      const room = { w: frame.clientWidth - 32, h: frame.clientHeight - 24 };
      const next = Math.min(
        0.9,
        room.w / inner.offsetWidth,
        room.h / inner.offsetHeight,
      );
      setScale(Number.isFinite(next) && next > 0.2 ? next : 0.85);
    };
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(inner);
    watcher.observe(frame);
    return () => watcher.disconnect();
  }, [Demo]);

  return (
    <div
      ref={ref}
      aria-hidden
      inert
      className="pointer-events-none flex size-full select-none items-center justify-center overflow-hidden"
    >
      <div
        ref={content}
        className="w-max max-w-none origin-center"
        style={{ transform: `scale(${scale})` }}
      >
        {Demo && <Demo />}
      </div>
    </div>
  );
}
