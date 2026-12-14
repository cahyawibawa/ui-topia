import { readFile } from "node:fs/promises";
import path from "node:path";
import { siteConfig } from "@/config/site";
import {
  type Doc,
  getGroup,
  getGroups,
  getNeighbours,
  getSections,
  publishedDocs,
} from "@/lib/docs";
import { convertRegistryPaths, getComponentsByName } from "@/lib/registry";

const fence = (code: string, language = "") =>
  `\`\`\`${language}\n${code.trimEnd()}\n\`\`\``;

const attr = (tag: string, name: string) =>
  new RegExp(`${name}=["{]+([^"}]+)["}]+`).exec(tag)?.[1];

/** What `ComponentSource` renders, as plain fenced files. */
async function sourceOf(tag: string) {
  const name = attr(tag, "name");
  const title = attr(tag, "title");
  const files = (name && getComponentsByName(name)?.files) || [];

  const blocks = await Promise.all(
    files.map(async (file, index) => {
      const code = convertRegistryPaths(
        await readFile(path.join(process.cwd(), file.path), "utf8"),
      );
      const target = (index === 0 && title) || file.target || file.path;
      return `${target}\n\n${fence(code, path.extname(file.path).slice(1) || "tsx")}`;
    }),
  );

  return blocks.join("\n\n");
}

/**
 * MDX → Markdown for agents. Prose, headings and code fences pass through as
 * written; the JSX the site renders from is swapped for what it stands for (an
 * install command, a source file) or dropped when it only makes sense on screen
 * (live previews, tabs, step wrappers).
 */
async function stripJsx(source: string) {
  // `<ResourceGroup title items={[…]} />` spans lines: turn it into a list first.
  const raw = source.replace(
    /<ResourceGroup\s+title="([^"]+)"\s+items=\{\[([\s\S]*?)\]\}\s*\/>/g,
    (_match, title: string, items: string) => {
      const links = [
        ...items.matchAll(
          /url:\s*"([^"]+)",\s*title:\s*"([^"]+)"(?:,\s*description:\s*"([^"]*)")?/g,
        ),
      ].map(
        ([, url, name, note]) =>
          `- [${name}](${url})${note ? `: ${note}` : ""}`,
      );
      return `### ${title}\n\n${links.join("\n")}`;
    },
  );
  const out: string[] = [];
  let inFence = false;
  // an opening tag that runs over several lines is read as one
  let open: string[] = [];

  for (const piece of raw.split("\n")) {
    if (open.length > 0) {
      open.push(piece.trim());
      if (!/\/?>\s*$/.test(piece) || /=>\s*$/.test(piece)) continue;
    } else if (
      !inFence &&
      /^<[A-Z]\w*\b/.test(piece.trim()) &&
      !/>\s*$/.test(piece.trim())
    ) {
      open = [piece.trim()];
      continue;
    }
    const line = open.length > 0 ? open.join(" ") : piece;
    open = [];

    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence) {
      out.push(line);
      continue;
    }

    const tag = line.trim();
    if (/^<ComponentCli\b/.test(tag)) {
      const name = attr(tag, "name") ?? "";
      out.push(
        fence(
          `npx shadcn@latest add ${name.startsWith("@") ? name : `@uitopia/${name}`}`,
          "bash",
        ),
      );
    } else if (/^<ComponentSource\b/.test(tag)) {
      out.push(await sourceOf(tag));
    } else if (/^<[A-Z]\w*\b.*\/>$/.test(tag)) {
      // a live demo or preview with nothing to say in text
    } else if (/^<Step>.*<\/Step>$/.test(tag)) {
      out.push(tag.replace(/<\/?Step>/g, ""));
    } else if (
      /^<\/?(ComponentPreview|CodeTabs|Tabs|TabsPanel|TabsList|Steps|MakerCredit)\b/.test(
        tag,
      ) ||
      /^<TabsTab\b.*<\/TabsTab>$/.test(tag)
    ) {
      // on-screen furniture
    } else {
      out.push(line);
    }
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

export const absolute = (pathname: string) =>
  new URL(pathname, siteConfig.url).toString();

/** A page as Markdown: title, description, then the body. */
export async function docToMarkdown(doc: Doc) {
  const { previous, next } = getNeighbours(doc);
  const body = await stripJsx(doc.raw);

  const related = [
    previous &&
      `- Previous: [${previous.title}](${absolute(`${previous.url}.md`)})`,
    next && `- Next: [${next.title}](${absolute(`${next.url}.md`)})`,
  ].filter(Boolean);

  return [
    `# ${doc.title}`,
    doc.description,
    body.trim(),
    related.length > 0 && related.join("\n"),
    `Source: ${absolute(doc.url)}`,
  ]
    .filter(Boolean)
    .join("\n\n")
    .concat("\n");
}

/** Published pages in sidebar order, the order `llms.txt` and prev/next use. */
export function orderedDocs() {
  return getGroups().flatMap(({ id }) =>
    getSections(id).flatMap(({ docs }) =>
      docs.filter((doc) => doc.status !== "soon"),
    ),
  );
}

/** The agent entry point: every published page, by group and section. */
export function llmsIndex() {
  const groups = publishedDocs
    .map((doc) => doc.group)
    .filter((id, i, all) => all.indexOf(id) === i);

  const sections = groups.flatMap((id) => {
    const group = getGroup(id);
    return getSections(id).map(({ title, docs }) => {
      const links = docs
        .filter((doc) => doc.status !== "soon")
        .map((doc) => {
          const note = doc.description ? `: ${doc.description}` : "";
          return `- [${doc.title}](${absolute(`${doc.url}.md`)})${note}`;
        });
      return links.length > 0
        ? `## ${group?.title ?? id} · ${title}\n\n${links.join("\n")}`
        : "";
    });
  });

  return [
    `# ${siteConfig.name}`,
    `> ${siteConfig.description}`,
    `Every page is also served as Markdown: add \`.md\` to its URL, or send \`Accept: text/markdown\`. The full docs in one file: [llms-full.txt](${absolute("/llms-full.txt")}). Components install with \`npx shadcn@latest add @uitopia/<name>\`.`,
    ...sections.filter(Boolean),
  ].join("\n\n");
}

/** A 404 that tells an agent where to look instead of returning a page of HTML. */
export const markdownNotFound = (pathname: string) =>
  [
    "# Not found",
    `\`${pathname.replace(/[\s`]+/g, " ")}\` isn't a page on ${siteConfig.name}.`,
    `Start from [llms.txt](${absolute("/llms.txt")}), which lists every page as Markdown.`,
  ].join("\n\n");
