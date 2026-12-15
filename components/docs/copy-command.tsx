"use client";

import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { cn } from "@/lib/utils";

// A one-line shell command with a [copy] button, for pages that point at a
// single thing to install. Package-manager tabs live in `InstallCommand`.
export function CopyCommand({
  command,
  className,
}: {
  command: string;
  className?: string;
}) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();

  return (
    // Outer radius = inner radius + padding: radius-xl is radius-md + 6px.
    <div
      className={cn(
        "not-prose flex items-center justify-between gap-4 rounded-xl bg-muted/60 py-1.5 pr-1.5 pl-4 font-mono text-[.8125rem]",
        className,
      )}
      data-slot="copy-command"
    >
      <div className="no-scrollbar flex min-w-0 items-center gap-3 overflow-x-auto whitespace-nowrap">
        <span aria-hidden="true" className="select-none text-muted-foreground">
          $
        </span>
        <code className="text-foreground">{command}</code>
      </div>
      <button
        aria-label="Copy command"
        className="after:-translate-x-1/2 after:-translate-y-1/2 relative grid shrink-0 cursor-pointer rounded-md px-2.5 py-1.5 text-muted-foreground text-xs outline-none transition-[color,background-color,scale] duration-150 ease-out-strong after:absolute after:top-1/2 after:left-1/2 after:size-full after:min-h-10 after:min-w-10 hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]"
        onClick={() => copyToClipboard(command)}
        type="button"
      >
        {/* Both labels stay in the DOM in one grid cell, so the button keeps
            the wider width and the swap cross-fades instead of popping. */}
        <span
          aria-hidden="true"
          className="col-start-1 row-start-1 transition-[opacity,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-[hidden=true]:opacity-0 data-[hidden=true]:blur-[4px] motion-reduce:data-[hidden=true]:blur-none"
          data-hidden={isCopied}
        >
          [copy]
        </span>
        <span
          aria-hidden="true"
          className="col-start-1 row-start-1 text-foreground transition-[opacity,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-[hidden=true]:opacity-0 data-[hidden=true]:blur-[4px] motion-reduce:data-[hidden=true]:blur-none"
          data-hidden={!isCopied}
        >
          [copied]
        </span>
        <span aria-live="polite" className="sr-only">
          {isCopied ? "Copied to clipboard" : ""}
        </span>
      </button>
    </div>
  );
}
