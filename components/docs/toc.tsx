"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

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

  if (items.length === 0) return null;

  return (
    <nav aria-label="On this page" className="text-[13px]">
      <p className="mb-2 font-medium">On this page</p>
      <ul>
        {items.map((item) => {
          const id = item.url.slice(1);
          return (
            <li key={item.url}>
              <a
                aria-current={active === id ? "location" : undefined}
                className={cn(
                  "block py-1 pr-2 text-muted-foreground leading-5 transition-colors duration-200 hover:text-foreground aria-[current]:text-foreground",
                  item.depth === 3 && "pl-3",
                  item.depth === 4 && "pl-6",
                )}
                href={item.url}
                onClick={() => setActive(id)}
              >
                {item.title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
