"use client";

import { useEffect, useMemo, useState } from "react";
import { BendToc } from "@/components/docs/bend-toc";

type TocItem = { title: string; url: string; depth: number };

export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string>();

  useEffect(() => {
    const elements = items
      .map((item) => document.getElementById(item.url.slice(1)))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    // The last heading may never reach the observed band on short pages.
    const atBottom = () =>
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 2;
    const last = elements.at(-1);

    const observer = new IntersectionObserver(
      (entries) => {
        if (atBottom() && last) {
          setActive(last.id);
          return;
        }
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    for (const el of elements) observer.observe(el);

    const onScroll = () => {
      if (atBottom() && last) setActive(last.id);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [items]);

  const rail = useMemo(
    () =>
      items.map((item) => ({
        id: item.url.slice(1),
        label: item.title,
        depth: Math.max(0, item.depth - 2),
      })),
    [items],
  );

  if (items.length === 0) return null;

  return (
    <BendToc items={rail} onValueChange={setActive} value={active ?? ""} />
  );
}
