import { docToMarkdown, orderedDocs } from "@/lib/docs-markdown";

export const dynamic = "force-static";

export async function GET() {
  const pages = await Promise.all(
    orderedDocs().map((doc) => docToMarkdown(doc)),
  );

  return new Response(pages.join("\n---\n\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
