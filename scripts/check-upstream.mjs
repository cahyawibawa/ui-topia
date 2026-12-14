/**
 * Checks that we know where we stand against Base UI.
 *
 * Base UI is the one upstream every component is built on, and it gains
 * primitives and changes behaviour between minors. A dependency bump alone
 * never tells us that, so this compares what the installed package exports
 * with what `registry/` wraps, and with what `upstream.json` says we decided.
 *
 *   - Every public Base UI primitive is either wrapped in `registry/`, listed
 *     under `planned` (we mean to wrap it), or listed under `skipped` with a
 *     reason. A new primitive in a bump has no entry, so the bump goes red until
 *     someone decides.
 *   - `baseUi.reviewed` is the Base UI minor we last read the release notes for.
 *     A bump to a new minor goes red until that is moved forward, which is the
 *     prompt to read https://github.com/mui/base-ui/releases first.
 *   - Entries that no longer match reality (wrapped now, or gone upstream) are
 *     reported so the file does not rot.
 *
 *   bun run check:upstream
 *
 * Patch releases never need a review. Also writes a summary to
 * $GITHUB_STEP_SUMMARY when it runs in CI.
 */
import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const state = JSON.parse(readFileSync("upstream.json", "utf8"));
const pkg = JSON.parse(
  readFileSync("node_modules/@base-ui/react/package.json", "utf8"),
);

// Subpath exports that are not components: internals, types and helpers.
const NOT_PRIMITIVES = /^(internals|types$|merge-props$|use-render$|unstable-)/;
const primitives = Object.keys(pkg.exports)
  .filter((key) => /^\.\/[a-z-]+$/.test(key))
  .map((key) => key.slice(2))
  .filter((name) => !NOT_PRIMITIVES.test(name));

const wrapped = new Set();
const scan = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) scan(path);
    else if (/\.tsx?$/.test(entry.name)) {
      const source = readFileSync(path, "utf8");
      for (const match of source.matchAll(/@base-ui\/react\/([a-z-]+)/g)) {
        wrapped.add(match[1]);
      }
    }
  }
};
scan("registry");

const planned = state.planned ?? {};
const skipped = state.skipped ?? {};
const minor = (version) => version.split(".").slice(0, 2).join(".");
const problems = [];

for (const name of primitives) {
  if (!wrapped.has(name) && !(name in planned) && !(name in skipped)) {
    problems.push(
      `New Base UI primitive "${name}" has no decision. Wrap it, or add it to "planned" or "skipped" in upstream.json.`,
    );
  }
}
for (const [section, entries] of [
  ["planned", planned],
  ["skipped", skipped],
]) {
  for (const [name, reason] of Object.entries(entries)) {
    if (typeof reason !== "string" || reason.trim() === "") {
      problems.push(`"${name}" under "${section}" needs a reason.`);
    }
    if (section === "skipped" && name in planned) {
      problems.push(
        `"${name}" is under both "planned" and "skipped". Keep one.`,
      );
    }
    if (!primitives.includes(name)) {
      problems.push(
        `"${name}" is under "${section}" but Base UI no longer exports it. Remove it from upstream.json.`,
      );
    } else if (wrapped.has(name)) {
      problems.push(
        `"${name}" is under "${section}" but registry/ already wraps it. Remove it from upstream.json.`,
      );
    }
  }
}
if (minor(pkg.version) !== minor(state.baseUi.reviewed)) {
  problems.push(
    `Base UI is ${pkg.version} but upstream.json was reviewed at ${state.baseUi.reviewed}. Read https://github.com/mui/base-ui/releases, then set "baseUi.reviewed" to "${pkg.version}".`,
  );
}

const lines = [
  `Base UI ${pkg.version} (reviewed at ${state.baseUi.reviewed})`,
  `${primitives.length} public primitives, ${primitives.filter((n) => wrapped.has(n)).length} wrapped`,
  ...Object.entries(planned).map(([n, why]) => `planned  ${n}: ${why}`),
  ...Object.entries(skipped).map(([n, why]) => `skipped  ${n}: ${why}`),
];
console.log(lines.join("\n"));

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### Base UI upstream\n\n${lines.map((line) => `- ${line}`).join("\n")}\n`,
  );
}

if (problems.length > 0) {
  console.error(`\n${problems.map((problem) => `✗ ${problem}`).join("\n")}`);
  process.exit(1);
}
console.log("\nupstream ok");
