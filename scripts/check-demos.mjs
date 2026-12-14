/**
 * Opens every primitive's docs page in Chrome and checks that its demos render.
 *
 * Catches the breakage a typecheck can't: a demo that throws, renders nothing,
 * shows stray list markers because a docs style leaked into it, or spills out
 * of its preview box. It reads the real, built site.
 *
 *   bun run check:demos                  every page in content/docs/ui/components
 *   bun run check:demos breadcrumb tabs  only these
 *   bun run check:demos --shots          also save a screenshot per preview
 *
 * Start the site first (`bun run build && bun run start`, or `bun run dev`); it
 * is read from DEMO_BASE, default http://localhost:3000. Needs Google Chrome.
 * Screenshots go to `.demo-check/`, one `<page>-<n>.png` per preview (gitignored).
 */
import { mkdir, readdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const BASE = process.env.DEMO_BASE ?? "http://localhost:3000";
const DIR = "content/docs/ui/components";
const SHOTS = process.argv.includes("--shots");
const wanted = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));

// Console noise that says nothing about a demo.
const IGNORED_ERRORS = [/favicon/i, /vercel/i, /\/_next\/image/i, /analytics/i];

/** Runs in the page: what is wrong with each preview on it. */
function inspectPreviews() {
  const found = [];
  const previews = document.querySelectorAll('[data-slot="preview"]');
  if (previews.length === 0) found.push("no preview on the page");

  previews.forEach((preview, index) => {
    const label = `preview ${index + 1}`;
    const stage = preview.querySelector(".preview") ?? preview;
    const box = stage.getBoundingClientRect();

    if (!stage.firstElementChild || box.width === 0 || box.height === 0) {
      found.push(`${label}: nothing rendered`);
      return;
    }
    // The loader's placeholder is a spinner and "Loading..." and nothing to
    // click; a demo that is itself a loading button has a button in it.
    if (
      /^\s*loading\.{0,3}\s*$/i.test(stage.textContent ?? "") &&
      !stage.querySelector("button, input, a, [role]")
    ) {
      found.push(`${label}: still on the loading placeholder`);
    }
    if (
      /failed to load|application error|something went wrong/i.test(
        stage.textContent ?? "",
      )
    ) {
      found.push(`${label}: shows an error message`);
    }
    for (const list of stage.querySelectorAll("ul, ol")) {
      const item = list.querySelector(":scope > li");
      if (!item) continue;
      const style = getComputedStyle(item);
      if (style.display === "list-item" && style.listStyleType !== "none") {
        found.push(
          `${label}: <${list.tagName.toLowerCase()}> shows list markers (${style.listStyleType}); a docs style is leaking in`,
        );
        break;
      }
    }
    for (const heading of stage.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
      if (Number.parseFloat(getComputedStyle(heading).marginTop) > 0) {
        found.push(
          `${label}: <${heading.tagName.toLowerCase()}> has a top margin; a docs style is leaking in`,
        );
        break;
      }
    }
    if (stage.scrollWidth > stage.clientWidth + 1) {
      found.push(
        `${label}: content is wider than its box (${stage.scrollWidth}px in ${stage.clientWidth}px)`,
      );
    }
  });
  return found;
}

const all = (await readdir(DIR))
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => file.replace(/\.mdx$/, ""));
const unknown = wanted.filter((slug) => !all.includes(slug));
if (unknown.length) {
  console.error(`no such page: ${unknown.join(", ")}`);
  process.exit(1);
}
const slugs = wanted.length ? all.filter((slug) => wanted.includes(slug)) : all;
if (SHOTS) await mkdir(".demo-check", { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { height: 900, width: 1280 } });

let errors = [];
page.on("pageerror", (error) => errors.push(`uncaught: ${error.message}`));
page.on("console", (message) => {
  if (message.type() !== "error") return;
  const text = message.text();
  const url = message.location().url;
  if (!IGNORED_ERRORS.some((pattern) => pattern.test(`${text} ${url}`))) {
    errors.push(`console: ${text}${url ? ` (${url})` : ""}`);
  }
});

const failures = [];
for (const slug of slugs) {
  errors = [];
  let problems;
  try {
    const response = await page.goto(`${BASE}/docs/ui/components/${slug}`, {
      waitUntil: "networkidle",
    });
    if (!response?.ok()) {
      problems = [`page returned ${response?.status()}`];
    } else {
      await page.waitForTimeout(300);
      problems = await page.evaluate(inspectPreviews);
      if (SHOTS) {
        const previews = page.locator('[data-slot="preview"]');
        for (let index = 0; index < (await previews.count()); index++) {
          await previews
            .nth(index)
            .screenshot({ path: `.demo-check/${slug}-${index + 1}.png` });
        }
      }
    }
  } catch (error) {
    problems = [`could not load: ${error.message}`];
  }
  problems.push(...errors);
  console.log(`${problems.length ? "✗" : "✓"} ${slug}`);
  for (const problem of problems) console.log(`    ${problem}`);
  if (problems.length) failures.push(slug);
}

await browser.close();
if (failures.length) {
  console.error(
    `\n${failures.length} of ${slugs.length} pages have broken demos: ${failures.join(", ")}`,
  );
  process.exit(1);
}
console.log(`\nall ${slugs.length} pages ok`);
