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
// `theme` is not listed: the `ui` umbrella must pull it in on its own.
const items = ["ui", "card-stack"];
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

  // A fresh create-next-app has no lib/utils.ts, so `@uitopia/utils` installs
  // `cn` itself. (After `shadcn init` the file exists and `add` needs
  // `--overwrite`; see the skill's setup notes.)
  run(
    "bunx",
    ["shadcn@latest", "add", ...items.map((n) => `@uitopia/${n}`), "--yes"],
    app,
  );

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
