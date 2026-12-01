"use client";

import { Dialog } from "@base-ui-components/react/dialog";
import { Menu, Search, X } from "lucide-react";
import { motion, useDragControls, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { GroupTabs, type NavGroup, SidebarNav } from "@/components/docs/nav";
import { matchSearchItems } from "@/components/docs/search";
import type { SearchItem } from "@/lib/docs";
import { playSound } from "@/lib/sounds";
import { cn } from "@/lib/utils";

const dockButton =
  "flex h-11 items-center gap-2 rounded-full px-4 text-sm outline-none transition-[background-color,scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96] [@media(hover:hover)]:hover:bg-accent";

/** Space the on-screen keyboard takes, and the height left above it (iOS overlays the keyboard instead of resizing the layout). */
function useKeyboard(active: boolean) {
  const [keyboard, setKeyboard] = useState({ inset: 0, height: 0 });

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!(active && viewport)) return;
    const update = () =>
      setKeyboard({
        inset: Math.max(
          0,
          Math.round(window.innerHeight - viewport.height - viewport.offsetTop),
        ),
        height: Math.round(viewport.height),
      });
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [active]);

  return active ? keyboard : { inset: 0, height: 0 };
}

// Mobile only: a floating dock holds Menu and Search, and either opens the
// same bottom drawer (links and a search field), like the Vercel dashboard.
export function MobileNav({
  groups,
  items,
}: {
  groups: NavGroup[];
  items: SearchItem[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  // Search from the dock focuses the field; Menu leaves the keyboard down.
  const focusSearch = useRef(false);
  const keyboard = useKeyboard(open);

  // Close on route change.
  useEffect(() => setOpen(false), [pathname]);

  const current = useMemo(
    () =>
      groups
        .flatMap((group) => group.sections)
        .flatMap((section) => section.items)
        .find((item) => item.url === pathname),
    [groups, pathname],
  );

  const q = query.trim().toLowerCase();
  const results = useMemo(
    () => (q ? matchSearchItems(items, q) : []),
    [items, q],
  );

  function show(search: boolean) {
    focusSearch.current = search;
    playSound("open");
    setOpen(true);
  }

  return (
    <Dialog.Root
      onOpenChange={(next) => {
        if (!next) playSound("close");
        setOpen(next);
      }}
      onOpenChangeComplete={(next) => {
        if (!next) setQuery("");
      }}
      open={open}
    >
      <div
        className={cn(
          "-translate-x-1/2 fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-0.5 rounded-full border bg-popover/85 p-1 shadow-lg/10 backdrop-blur-md transition-[opacity,translate] duration-200 ease-out md:hidden",
          open && "pointer-events-none translate-y-2 opacity-0",
        )}
      >
        <button
          aria-label={`${current?.title ?? "Menu"}, open navigation`}
          className={cn(dockButton, "min-w-0")}
          onClick={() => show(false)}
          type="button"
        >
          <Menu className="size-4 shrink-0" />
          <span className="truncate font-medium">
            {current?.title ?? "Menu"}
          </span>
        </button>
        <span aria-hidden="true" className="h-5 w-px bg-border" />
        <button
          aria-label="Search documentation"
          className={cn(dockButton, "px-3.5")}
          onClick={() => show(true)}
          type="button"
        >
          <Search className="size-4" />
        </button>
      </div>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] transition-[opacity] duration-300 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-200 md:hidden" />
        <Dialog.Popup
          className="fixed inset-x-0 bottom-0 z-50 outline-none transition-[translate,bottom] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:translate-y-full data-starting-style:translate-y-full data-ending-style:duration-200 motion-reduce:transition-none md:hidden"
          initialFocus={() =>
            focusSearch.current ? inputRef.current : popupRef.current
          }
          ref={popupRef}
          style={{ bottom: keyboard.inset }}
        >
          <Dialog.Title className="sr-only">Navigation</Dialog.Title>
          <motion.div
            className="flex h-[min(85dvh,44rem)] flex-col rounded-t-3xl border border-b-0 bg-popover shadow-2xl"
            drag={reduceMotion ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragControls={dragControls}
            dragElastic={{ top: 0, bottom: 0.6 }}
            dragListener={false}
            style={
              keyboard.height ? { maxHeight: keyboard.height - 16 } : undefined
            }
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 500) setOpen(false);
            }}
          >
            {/* Only the handle and search row start a drag, so the list below
                keeps scrolling normally. */}
            <div
              className="shrink-0 touch-none px-4 pt-2 pb-3"
              onPointerDown={(event) => dragControls.start(event)}
            >
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-muted-foreground/25" />
              <div className="flex items-center gap-2">
                <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-4 text-muted-foreground">
                  <Search className="size-4 shrink-0" />
                  <input
                    className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
                    aria-label="Search documentation"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search documentation..."
                    ref={inputRef}
                    type="search"
                    value={query}
                  />
                </label>
                <Dialog.Close
                  aria-label="Close navigation"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground outline-none transition-[background-color,scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]"
                >
                  <X className="size-4" />
                </Dialog.Close>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {q ? (
                <ul className="flex flex-col gap-px text-sm">
                  {results.length === 0 && (
                    <li className="px-2 py-8 text-center text-muted-foreground">
                      No results.
                    </li>
                  )}
                  {results.map((item) => (
                    <li key={item.url}>
                      <Link
                        className="flex min-h-11 items-center justify-between gap-4 rounded-xl px-3 py-2 active:bg-accent"
                        href={item.url}
                        onClick={() => {
                          playSound("navigate");
                          // Same page: the route doesn't change, so close here.
                          setOpen(false);
                        }}
                      >
                        <span>{item.title}</span>
                        <span className="text-muted-foreground text-xs">
                          {item.group}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  <GroupTabs
                    groups={groups}
                    onNavigate={() => setOpen(false)}
                  />
                  <SidebarNav
                    className="mt-6"
                    groups={groups}
                    onNavigate={() => setOpen(false)}
                  />
                </>
              )}
            </div>
          </motion.div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
