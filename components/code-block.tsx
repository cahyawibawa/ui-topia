import { CopyButton } from "@/components/copy-button";
import { highlightCode } from "@/lib/highlight-code";
import { cn } from "@/lib/utils";

// Highlighted on the server, so the browser only receives finished HTML.
export async function CodeBlock({
  code,
  language = "tsx",
  showLineNumbers = false,
  fullHeight = false,
}: {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  fullHeight?: boolean;
}) {
  const html = await highlightCode(code, language, { showLineNumbers });

  return (
    <figure
      data-rehype-pretty-code-figure=""
      className={cn(
        "!m-0 !mt-0 !border-0 relative",
        fullHeight && "flex h-full min-h-0 flex-col",
      )}
    >
      <CopyButton value={code} />
      <div
        className={cn(
          fullHeight &&
            "min-h-0 flex-1 overflow-auto [&_pre]:h-full [&_pre]:min-h-full",
        )}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </figure>
  );
}
