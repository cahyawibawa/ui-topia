/**
 * Checks that every registry item declares what its files import.
 *
 * `shadcn add @uitopia/<name>` installs only what `registry.json` lists, so a
 * file that imports `lucide-react` without listing it builds here (the repo has
 * it) and fails in a fresh project. For each item this checks that
 *
 *   - every npm package a file imports is in `dependencies`,
 *   - every `@/registry/...` import is covered by `registryDependencies`,
 *   - nothing declared goes unused.
 *
 *   bun run check:registry        report problems, exit 1 if there are any
 *   bun run check:registry --fix  rewrite the lists in registry.json from imports
 *
 * Items without files (the `ui` umbrella) are bundles and are left alone.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";

const FIX = process.argv.includes("--fix");
const registry = JSON.parse(readFileSync("registry.json", "utf8"));
const items = new Map(registry.items.map((item) => [item.name, item]));
const itemByFile = new Map(
  registry.items.flatMap((item) =>
    (item.files ?? []).map((file) => [file.path, item.name]),
  ),
);

// Provided by the consuming app, never listed on an item.
const PROVIDED = new Set(["react", "react-dom", "next"]);
const IMPORT =
  /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']|require\(\s*["']([^"']+)["']\s*\)/g;

const packageOf = (specifier) => {
  const [scope, name] = specifier.split("/");
  return specifier.startsWith("@") ? `${scope}/${name}` : scope;
};

/** The item that owns an `@/registry/...` import, or null when it is not one. */
const registryTarget = (specifier) => {
  const match = specifier.match(
    /^@\/registry\/(ui|hooks|lib|components)\/(.+)$/,
  );
  if (!match) return null;
  const base = `registry/${match[1]}/${match[2]}`;
  for (const candidate of [
    `${base}.tsx`,
    `${base}.ts`,
    `${base}/index.tsx`,
    `${base}/index.ts`,
  ]) {
    if (itemByFile.has(candidate)) return itemByFile.get(candidate);
  }
  return null;
};

const problems = [];
const report = (item, message) => problems.push(`${item.name}: ${message}`);

for (const item of items.values()) {
  if (!item.files?.length) continue;
  const files = (item.files ?? []).map((file) => file.path);
  const imported = new Set();
  const importedItems = new Set();

  for (const path of files) {
    let source;
    try {
      source = readFileSync(path, "utf8");
    } catch {
      report(item, `file ${path} does not exist`);
      continue;
    }
    for (const match of source.matchAll(IMPORT)) {
      const specifier = match[1] ?? match[2];
      if (specifier.startsWith(".") || specifier.startsWith("node:")) continue;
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
    if (!declared.has(pkg))
      report(item, `imports "${pkg}" but does not list it in dependencies`);
  }
  for (const pkg of declared) {
    if (!imported.has(pkg) && !PROVIDED.has(pkg))
      report(item, `lists "${pkg}" in dependencies but never imports it`);
  }

  const declaredItems = new Set(
    (item.registryDependencies ?? [])
      .filter((dep) => dep.startsWith("@uitopia/"))
      .map((dep) => dep.slice("@uitopia/".length)),
  );
  for (const name of importedItems) {
    if (!declaredItems.has(name))
      report(
        item,
        `imports registry item "${name}" but does not list @uitopia/${name} in registryDependencies`,
      );
  }
  for (const name of declaredItems) {
    if (!items.has(name))
      report(
        item,
        `registryDependencies lists @uitopia/${name}, which is not in registry.json`,
      );
    else if (!importedItems.has(name))
      report(
        item,
        `lists @uitopia/${name} in registryDependencies but never imports it`,
      );
  }

  if (FIX) {
    const keep = (item.dependencies ?? []).filter((dep) => PROVIDED.has(dep));
    const dependencies = [...new Set([...keep, ...imported])].sort();
    if (dependencies.length) item.dependencies = dependencies;
    else delete item.dependencies;
    const others = (item.registryDependencies ?? []).filter(
      (dep) => !dep.startsWith("@uitopia/"),
    );
    const registryDependencies = [
      ...others,
      ...[...importedItems].sort().map((name) => `@uitopia/${name}`),
    ];
    if (registryDependencies.length)
      item.registryDependencies = registryDependencies;
    else delete item.registryDependencies;
  }
}

if (FIX) {
  writeFileSync("registry.json", `${JSON.stringify(registry, null, 2)}\n`);
  console.log("registry.json rewritten from imports");
  process.exit(0);
}

if (problems.length) {
  console.error(`${problems.length} registry problem(s):\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`registry ok: ${items.size} items checked`);
