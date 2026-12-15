/**
 * Checks that every registry item declares what its files import.
 *
 * `shadcn add @uitopia/<name>` installs only what `registry.json` lists, so a
 * file that imports `lucide-react` without listing it builds here (the repo has
 * it) and fails in a fresh project. For each item this checks that
 *
 *   - every npm package a file imports is in `dependencies`,
 *   - every `@/registry/...` import is covered by `registryDependencies`, written
 *     as `@uitopia/<name>` (the form components.json resolves),
 *   - every relative import is one of the item's own `files`,
 *   - nothing declared goes unused, and no item name appears twice.
 *
 *   bun run check:registry        report problems, exit 1 if there are any
 *   bun run check:registry --fix  rewrite the lists in registry.json from imports
 *
 * Items without files (the `ui` umbrella) are bundles and are left alone. When
 * a name appears twice, `--fix` keeps the last entry: that is the one
 * `shadcn build` writes to public/r. `cn` is a package like any other: an item
 * that imports it lists `cn` in `dependencies`, so it installs without a
 * `lib/utils.ts`. A file that imports `@/lib/utils` is reported, because that
 * path only exists in projects that happen to have it.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, normalize } from "node:path";

const FIX = process.argv.includes("--fix");
const REGISTRY_URL = /^https:\/\/uitopia\.vercel\.app\/r\/(.+)\.json$/;
const registry = JSON.parse(readFileSync("registry.json", "utf8"));
const items = new Map(registry.items.map((item) => [item.name, item]));
const itemByFile = new Map(
  registry.items.flatMap((item) =>
    (item.files ?? []).map((file) => [file.path, item.name]),
  ),
);

// Provided by every React project, so never listed on an item.
const PROVIDED = new Set(["react", "react-dom"]);
const IMPORT =
  /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']|require\(\s*["']([^"']+)["']\s*\)/g;
const REEXPORT =
  /\bexport\s+(?:type\s+)?(?:\*|\{[^}]*\})(?:\s+as\s+\w+)?\s+from\s*["']@\/registry\//;
const EXTENSIONS = ["", ".tsx", ".ts", "/index.tsx", "/index.ts"];

const packageOf = (specifier) => {
  const [scope, name] = specifier.split("/");
  return specifier.startsWith("@") ? `${scope}/${name}` : scope;
};

/** Commented-out imports are not imports. */
const withoutComments = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** The item that owns an `@/registry/...` import, or null when it is not one. */
const registryTarget = (specifier) => {
  const match = specifier.match(
    /^@\/registry\/(ui|hooks|lib|components)\/(.+)$/,
  );
  if (!match) return null;
  const base = `registry/${match[1]}/${match[2]}`;
  for (const extension of EXTENSIONS) {
    const owner = itemByFile.get(`${base}${extension}`);
    if (owner) return owner;
  }
  return null;
};

/** The item a registryDependencies entry points at, in whatever form it is written. */
const itemOfDependency = (dependency) => {
  const name = dependency.startsWith("@uitopia/")
    ? dependency.slice("@uitopia/".length)
    : (dependency.match(REGISTRY_URL)?.[1] ??
      (dependency.startsWith("@/") ? dependency.slice(2) : dependency));
  return items.has(name) ? name : null;
};

const problems = [];
const report = (item, message) => problems.push(`${item.name}: ${message}`);

const seen = new Set();
for (const item of registry.items) {
  if (seen.has(item.name)) {
    problems.push(`${item.name}: appears more than once in registry.json`);
  }
  seen.add(item.name);
}

for (const item of registry.items) {
  if (!item.files?.length) continue;
  const files = item.files.map((file) => file.path);
  const imported = new Set();
  const importedItems = new Set();

  for (const path of files) {
    let source;
    try {
      source = withoutComments(readFileSync(path, "utf8"));
    } catch {
      report(item, `file ${path} does not exist`);
      continue;
    }
    // The shadcn CLI rewrites `@/registry/...` in import declarations only, so a
    // re-export installs as a path that does not exist in the consumer's project.
    if (REEXPORT.test(source)) {
      report(
        item,
        `${path} re-exports from "@/registry/..."; import the names, then export them`,
      );
    }
    for (const match of source.matchAll(IMPORT)) {
      const specifier = match[1] ?? match[2];
      if (specifier.startsWith("node:")) continue;
      if (specifier.startsWith(".")) {
        const base = normalize(join(dirname(path), specifier));
        const resolved = EXTENSIONS.map(
          (extension) => `${base}${extension}`,
        ).find(
          (candidate) => existsSync(candidate) && /\.\w+$/.test(candidate),
        );
        if (resolved && !files.includes(resolved)) {
          report(
            item,
            `imports ${specifier}, but ${resolved} is not in its files`,
          );
        }
        continue;
      }
      if (specifier === "@/lib/utils") {
        report(
          item,
          `${path} imports "@/lib/utils"; import { cn } from "cn" so it installs without a lib/utils.ts`,
        );
      }
      if (specifier.startsWith("@/")) {
        const owner = registryTarget(specifier);
        if (owner && owner !== item.name) importedItems.add(owner);
        continue;
      }
      const pkg = packageOf(specifier);
      if (PROVIDED.has(pkg) || builtinModules.includes(pkg)) continue;
      imported.add(pkg);
    }
  }

  const declared = new Set(item.dependencies ?? []);
  for (const pkg of imported) {
    if (!declared.has(pkg)) {
      report(item, `imports "${pkg}" but does not list it in dependencies`);
    }
  }
  for (const pkg of declared) {
    if (!imported.has(pkg) && !PROVIDED.has(pkg)) {
      report(item, `lists "${pkg}" in dependencies but never imports it`);
    }
  }

  const declaredItems = new Set();
  for (const dependency of item.registryDependencies ?? []) {
    const name = itemOfDependency(dependency);
    if (!name) continue; // not one of ours (a shadcn built-in, say)
    if (dependency !== `@uitopia/${name}`) {
      report(item, `lists ${dependency}; write it as @uitopia/${name}`);
    } else if (declaredItems.has(name)) {
      report(item, `lists @uitopia/${name} twice`);
    }
    declaredItems.add(name);
  }
  for (const name of importedItems) {
    if (!declaredItems.has(name)) {
      report(
        item,
        `imports registry item "${name}" but does not list @uitopia/${name} in registryDependencies`,
      );
    }
  }
  for (const name of declaredItems) {
    if (!importedItems.has(name)) {
      report(
        item,
        `lists @uitopia/${name} in registryDependencies but never imports it`,
      );
    }
  }

  if (FIX) {
    const keep = (item.dependencies ?? []).filter((dep) => PROVIDED.has(dep));
    const dependencies = [...new Set([...keep, ...imported])].sort();
    if (dependencies.length) item.dependencies = dependencies;
    else delete item.dependencies;
    const others = (item.registryDependencies ?? []).filter(
      (dep) => !itemOfDependency(dep),
    );
    const wanted = new Set(importedItems);
    const registryDependencies = [
      ...others,
      ...[...wanted].sort().map((name) => `@uitopia/${name}`),
    ];
    if (registryDependencies.length) {
      item.registryDependencies = registryDependencies;
    } else {
      delete item.registryDependencies;
    }
  }
}

if (FIX) {
  const missing = problems.filter((problem) =>
    problem.includes("does not exist"),
  );
  if (missing.length) {
    console.error("not rewriting registry.json: a file is missing\n");
    for (const problem of missing) console.error(`  ${problem}`);
    process.exit(1);
  }
  registry.items = registry.items.filter(
    (item, index) =>
      registry.items.findLastIndex((other) => other.name === item.name) ===
      index,
  );
  writeFileSync("registry.json", `${JSON.stringify(registry, null, 2)}\n`);
  console.log("registry.json rewritten from imports");
  // Re-exports can't be fixed from the lists, so don't claim success.
  const manual = problems.filter(
    (problem) =>
      problem.includes("re-exports") ||
      problem.includes('imports "@/lib/utils"'),
  );
  if (manual.length) {
    console.error("\nstill needs a manual fix:\n");
    for (const problem of manual) console.error(`  ${problem}`);
    process.exit(1);
  }
  process.exit(0);
}

if (problems.length) {
  console.error(`${problems.length} registry problem(s):\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`registry ok: ${registry.items.length} items checked`);
