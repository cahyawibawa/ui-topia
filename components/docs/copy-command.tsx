"use client";

import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { cn } from "@/lib/utils";

// A one-line shell command that copies when you click anywhere on the box, for
// pages that point at a single thing to install. Package-manager tabs live in
// `InstallCommand`.
export function CopyCommand({
  command,
  className,
}: {
  command: string;
  className?: string;
}) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();

  return (
    <div
      className={cn("not-prose relative", className)}
      data-slot="copy-command"
    >
      {/* Outer radius = inner radius + padding: radius-xl is radius-md + 6px.
          The press scale is 0.98, not 0.96: on a box this wide 0.96 would pull
          each edge in by about 14px. */}
      <button
        aria-label={`Copy command: ${command}`}
        className="group flex min-h-10 w-full cursor-pointer items-center justify-between gap-4 rounded-xl bg-muted/60 py-1.5 pr-1.5 pl-4 text-left font-mono text-[.8125rem] outline-none transition-[background-color,scale] duration-150 ease-out-strong hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
        onClick={() => copyToClipboard(command)}
        type="button"
      >
        <span className="no-scrollbar flex min-w-0 items-center gap-3 overflow-x-auto whitespace-nowrap">
          <span
            aria-hidden="true"
            className="select-none text-muted-foreground"
          >
            $
          </span>
          <code className="text-foreground">{command}</code>
        </span>
        {/* Both labels stay in the DOM in one grid cell, so the box keeps the
            wider width and the swap cross-fades instead of popping. */}
        <span
          aria-hidden="true"
          className="grid shrink-0 rounded-md px-2.5 py-1.5 text-muted-foreground text-xs transition-[color,background-color] duration-150 ease-out-strong group-hover:bg-foreground/5 group-hover:text-foreground"
        >
          <span
            className="col-start-1 row-start-1 transition-[opacity,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-[hidden=true]:opacity-0 data-[hidden=true]:blur-[4px] motion-reduce:data-[hidden=true]:blur-none"
            data-hidden={isCopied}
          >
            [copy]
          </span>
          <span
            className="col-start-1 row-start-1 text-foreground transition-[opacity,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-[hidden=true]:opacity-0 data-[hidden=true]:blur-[4px] motion-reduce:data-[hidden=true]:blur-none"
            data-hidden={!isCopied}
          >
            [copied]
          </span>
        </span>
      </button>
      <span aria-live="polite" className="sr-only">
        {isCopied ? "Copied to clipboard" : ""}
      </span>
    </div>
  );
}
