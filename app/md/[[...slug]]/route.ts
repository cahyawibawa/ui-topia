import { getDoc, publishedDocs } from "@/lib/docs";
import {
  docToMarkdown,
  llmsIndex,
  markdownNotFound,
} from "@/lib/docs-markdown";

// Reached through the rewrites in next.config.ts: `/docs/<page>.md`, and
// `/docs/<page>` when the request asks for `Accept: text/markdown`.
const headers = {
  "Content-Type": "text/markdown; charset=utf-8",
  Vary: "Accept",
  // the HTML page is the canonical one
  "X-Robots-Tag": "noindex",
};

export function generateStaticParams() {
  return [{ slug: [] }, ...publishedDocs.map((doc) => ({ slug: doc.slug }))];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug?: string[] }> },
) {
  const { slug = [] } = await params;
  if (slug.length === 0) return new Response(llmsIndex(), { headers });

  const doc = getDoc(slug);
  if (!doc || doc.status === "soon") {
    return new Response(markdownNotFound(`/docs/${slug.join("/")}`), {
      status: 404,
      headers: { ...headers, "Cache-Control": "no-store" },
    });
  }

  return new Response(await docToMarkdown(doc), { headers });
}
