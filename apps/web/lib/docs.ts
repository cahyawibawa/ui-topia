import { allDocs } from "content-collections";

export type Doc = (typeof allDocs)[number];

export type DocGroup = {
  id: string;
  title: string;
  description: string;
};

/** Top-level folders of `content/docs`, in tab order. The first is where `/docs` lands: motion is the collection's core. */
const GROUPS: DocGroup[] = [
  {
    id: "motion",
    title: "Motion",
    description: "A collection of Motion animations.",
  },
  {
    id: "vault",
    title: "Vault",
    description: "Learning in public: notes on building components.",
  },
  {
    id: "ui",
    title: "Base",
    description: "A collection of Base UI components.",
  },
];

function rank(doc: Doc) {
  const leaf = doc.slug.at(-1);
  if (doc.slug.length === 1) return 0; // group index
  return leaf === "installation" ? 1 : 2;
}

function compare(a: Doc, b: Doc) {
  return (
    rank(a) - rank(b) || a.order - b.order || a.title.localeCompare(b.title)
  );
}

/** Folder names that read better as a section title than their capitalised selves. */
const SECTION_TITLES: Record<string, string> = { type: "Kinetic Type" };

/** The sections that always lead, in order; any other keeps the order it was found in. */
const SECTION_ORDER = ["Getting Started", "Components", "Kinetic Type"];

function sectionOf(doc: Doc) {
  if (doc.slug.includes("components")) return "Components";
  // <group>/<topic>/<page> → a section named after the topic folder
  const topic = doc.slug[1];
  if (topic && doc.slug.length > 2) {
    return (
      SECTION_TITLES[topic] ?? topic.charAt(0).toUpperCase() + topic.slice(1)
    );
  }
  return doc.group === "vault" ? "Vault" : "Getting Started";
}

/** Everything except drafts: nav, sitemap and static params read this. */
export const publishedDocs = allDocs.filter((doc) => doc.status !== "draft");

/** How long a doc keeps its "new" tag, counted from `publishedAt`. */
const NEW_DAYS = 7;
/** At most this many docs wear the tag at once, newest first, so a busy week stays quiet. */
const NEW_MAX = 3;

const newUrls = new Set(
  publishedDocs
    .flatMap((doc) =>
      doc.new === true && doc.status !== "soon" && doc.publishedAt
        ? [{ at: new Date(doc.publishedAt).getTime(), url: doc.url }]
        : [],
    )
    // not in the future either: a page dated ahead of time hasn't shipped yet
    .filter(
      ({ at }) =>
        at <= Date.now() && Date.now() - at <= NEW_DAYS * 24 * 60 * 60 * 1000,
    )
    .sort((a, b) => b.at - a.at)
    .slice(0, NEW_MAX)
    .map(({ url }) => url),
);

/**
 * Whether the sidebar tags a doc "new": opt in with `new: true` in its
 * frontmatter. The tag lapses NEW_DAYS after `publishedAt` and is capped at the
 * NEW_MAX newest docs, so nothing needs cleaning up by hand. It is read when the
 * site is built, so a tag can outlive its week until the next deploy.
 */
export function isNew(doc: Doc) {
  return newUrls.has(doc.url);
}

export function getDoc(slug: string[]) {
  const url = ["/docs", ...slug].join("/");
  return publishedDocs.find((doc) => doc.url === url);
}

export function getGroups() {
  return GROUPS.filter((group) =>
    publishedDocs.some((d) => d.group === group.id),
  );
}

export function getGroup(id: string) {
  return GROUPS.find((group) => group.id === id);
}

export type DocSection = { title: string; icon: string; docs: Doc[] };

export function getSections(groupId: string): DocSection[] {
  const sections = new Map<string, Doc[]>();

  for (const doc of publishedDocs
    .filter((d) => d.group === groupId)
    .sort(compare)) {
    const title = sectionOf(doc);
    sections.set(title, [...(sections.get(title) ?? []), doc]);
  }

  const rank = (title: string) => {
    const i = SECTION_ORDER.indexOf(title);
    return i === -1 ? SECTION_ORDER.length : i;
  };

  return [...sections]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([title, docs]) => ({
      title,
      icon: title.toLowerCase().replace(/\s+/g, "-"),
      docs,
    }));
}

/** Reading order within a group, used for prev/next. */
export function getNeighbours(doc: Doc) {
  const ordered = getSections(doc.group)
    .flatMap((s) => s.docs)
    .filter((d) => d.status !== "soon" || d.url === doc.url);
  const index = ordered.findIndex((d) => d.url === doc.url);
  return {
    previous: index > 0 ? ordered[index - 1] : undefined,
    next: index < ordered.length - 1 ? ordered[index + 1] : undefined,
  };
}

export function getSearchIndex() {
  return publishedDocs.map((doc) => ({
    title: doc.title,
    description: doc.description ?? "",
    url: doc.url,
    group: getGroup(doc.group)?.title ?? doc.group,
  }));
}

export type SearchItem = ReturnType<typeof getSearchIndex>[number];

export { allDocs };
