/**
 * Smoke-test the install path a consumer (portfolio, studio, anyone) uses.
 *
 * Scaffolds a throwaway Next + Tailwind v4 app outside the repo, points its
 * `@uitopia` registry at a base URL, runs `shadcn add` for the `ui` umbrella
 * (which must pull in the theme itself) and one Motion piece, then checks the
 * tokens landed, the types resolve and the app builds.
 *
 *   bun run smoke:install                     # against https://uitopia.vercel.app
 *   bun run smoke:install -- --url http://localhost:3000   # against `bun run dev`
 *   bun run smoke:install -- --items theme,button   # only what a project needs
 *   bun run smoke:install -- --keep           # leave the temp app for poking
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};

const url = option("url", "https://uitopia.vercel.app");
if (!url || url.startsWith("--")) {
  console.error("--url needs a value, e.g. --url http://localhost:3000");
  process.exit(1);
}
const base = url.replace(/\/$/, "");
// By default neither `theme` nor `cn` is listed: the `ui` umbrella must pull
// them in on its own, so `ui` alone has to typecheck. `--items theme,button`
// covers the flow the skill recommends: the theme, then only the components
// the project needs. A Motion piece is added afterwards.
const itemsArg = option("items", "ui");
if (!itemsArg || itemsArg.startsWith("--")) {
  console.error("--items needs a value, e.g. --items theme,button");
  process.exit(1);
}
const items = itemsArg.split(",").map((item) => item.trim());
if (items.some((item) => !item)) {
  console.error("--items has an empty entry, e.g. --items theme,button");
  process.exit(1);
}
// `theme` alone installs no component, so there is no `cn` to expect.
const expectsCn = items.some((item) => item !== "theme");
const motionItem = "card-stack";
// A mapping alone doesn't prove its value landed, so check values, the dark
// palette and the animate plugin too.
const tokens = [
  "--radius: 0.625rem",
  "--color-info",
  "--info: oklch",
  "--ease-drawer",
  ".dark",
  "tailwindcss-animate",
];

const root = mkdtempSync(join(tmpdir(), "uitopia-smoke-"));
const app = join(root, "app");

function run(cmd, cmdArgs, cwd = root) {
  console.log(`\n$ ${cmd} ${cmdArgs.join(" ")}`);
  const { status, error } = spawnSync(cmd, cmdArgs, { cwd, stdio: "inherit" });
  if (error) throw new Error(`could not run ${cmd}: ${error.message}`);
  if (status !== 0)
    throw new Error(`${cmd} ${cmdArgs[0]} exited with ${status}`);
}

let failed = false;
try {
  run("bunx", [
    "create-next-app@latest",
    "app",
    "--ts",
    "--tailwind",
    "--app",
    "--no-src-dir",
    "--no-eslint",
    "--import-alias",
    "@/*",
    "--use-bun",
    "--yes",
  ]);

  writeFileSync(
    join(app, "components.json"),
    `${JSON.stringify(
      {
        $schema: "https://ui.shadcn.com/schema.json",
        style: "default",
        rsc: true,
        tsx: true,
        tailwind: {
          config: "",
          css: "app/globals.css",
          baseColor: "zinc",
          cssVariables: true,
        },
        aliases: {
          components: "@/components",
          utils: "@/lib/utils",
          ui: "@/components/ui",
          lib: "@/lib",
          hooks: "@/hooks",
        },
        iconLibrary: "lucide",
        registries: { "@uitopia": `${base}/r/{name}.json` },
      },
      null,
      2,
    )}\n`,
  );

  // No `shadcn init`, so there is no lib/utils.ts. Components import `cn` from
  // the `cn` package, which each item declares, so `ui` must work on its own.
  run(
    "bunx",
    ["shadcn@latest", "add", ...items.map((n) => `@uitopia/${n}`), "--yes"],
    app,
  );
  run("bunx", ["tsc", "--noEmit"], app);

  // Checked before any Motion piece: `card-stack` also declares `cn`, so after
  // adding it this would pass even if `ui` alone did not bring `cn` in.
  const pkg = JSON.parse(readFileSync(join(app, "package.json"), "utf8"));
  if (expectsCn && !pkg.dependencies?.cn) {
    throw new Error(
      `${items.join(", ")} did not add \`cn\` to package.json dependencies`,
    );
  }

  // A Motion piece on top, as a project would add one later.
  run("bunx", ["shadcn@latest", "add", `@uitopia/${motionItem}`, "--yes"], app);

  const css = readFileSync(join(app, "app/globals.css"), "utf8");
  const missing = tokens.filter((t) => !css.includes(t));
  if (missing.length) {
    throw new Error(`app/globals.css is missing tokens: ${missing.join(", ")}`);
  }

  run("bunx", ["tsc", "--noEmit"], app);
  run("bun", ["run", "build"], app);
  console.log("\nsmoke install ok");
} catch (error) {
  failed = true;
  console.error(`\nsmoke install FAILED: ${error.message}`);
  console.error(`app kept at ${app}`);
}

if (!(failed || flag("keep"))) rmSync(root, { recursive: true, force: true });
else if (!failed) console.log(`app kept at ${app}`);
process.exit(failed ? 1 : 0);
