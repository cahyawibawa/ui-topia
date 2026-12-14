import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { Icons } from "@/registry/components/icons";

async function loadAssets(): Promise<
  { name: string; data: Buffer; weight: 400 | 600; style: "normal" }[]
> {
  const [
    { base64Font: normal },
    { base64Font: mono },
    { base64Font: semibold },
  ] = await Promise.all([
    import("./geist-regular-otf.json").then((mod) => mod.default || mod),
    import("./geistmono-regular-otf.json").then((mod) => mod.default || mod),
    import("./geist-semibold-otf.json").then((mod) => mod.default || mod),
  ]);

  return [
    {
      name: "Geist",
      data: Buffer.from(normal, "base64"),
      weight: 400 as const,
      style: "normal" as const,
    },
    {
      name: "Geist Mono",
      data: Buffer.from(mono, "base64"),
      weight: 400 as const,
      style: "normal" as const,
    },
    {
      name: "Geist",
      data: Buffer.from(semibold, "base64"),
      weight: 600 as const,
      style: "normal" as const,
    },
  ];
}

// The sky with the crochet critters round its edges and the middle left clear,
// resized from public/images/Whimsical Yarn Monsters in the Sky.png.
async function loadPlate() {
  const data = await readFile(join(process.cwd(), "app/api/og/plate.jpg"));
  return `data:image/jpeg;base64,${data.toString("base64")}`;
}

// satori ignores line-clamp, so keep the description to what fits three lines
function clamp(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") || "ui/topia";
  const description =
    searchParams.get("description") ||
    (title ? `Learn about the ${title} component.` : "A modern UI library");

  const [fonts, plate] = await Promise.all([loadAssets(), loadPlate()]);

  return new ImageResponse(
    <div
      tw="flex h-full w-full text-black"
      style={{ fontFamily: "Geist Sans" }}
    >
      {/* biome-ignore lint/performance/noImgElement: ImageResponse renders plain <img> via satori */}
      <img
        alt=""
        height={628}
        src={plate}
        style={{ position: "absolute", left: 0, top: 0 }}
        width={1200}
      />
      <div
        tw="flex absolute items-center"
        style={{ left: 380, top: 0, bottom: 0, width: 640 }}
      >
        <div tw="flex relative w-full">
          <div
            tw="flex absolute"
            style={{
              left: 64,
              right: -64,
              top: -56,
              bottom: 56,
              borderRadius: 40,
              backgroundColor: "rgba(255, 255, 255, 0.4)",
              boxShadow: "0 16px 40px rgba(10, 40, 140, 0.18)",
            }}
          />
          <div
            tw="flex absolute"
            style={{
              left: 32,
              right: -32,
              top: -28,
              bottom: 28,
              borderRadius: 40,
              backgroundColor: "rgba(255, 255, 255, 0.65)",
              boxShadow: "0 16px 40px rgba(10, 40, 140, 0.18)",
            }}
          />
          <div
            tw="flex flex-col w-full"
            style={{
              padding: 44,
              minHeight: 300,
              borderRadius: 40,
              backgroundColor: "#ffffff",
              boxShadow: "0 24px 64px rgba(10, 40, 140, 0.28)",
            }}
          >
            <div
              tw="flex"
              style={{
                fontWeight: 600,
                fontSize: 56,
                lineHeight: 1.1,
                letterSpacing: "-0.04em",
                color: "#0b1b3a",
                lineClamp: 2,
              }}
            >
              {title}
            </div>
            <div
              tw="flex mt-4"
              style={{
                fontFamily: "Geist Mono",
                fontSize: 22,
                lineHeight: 1.5,
                color: "#4b5b78",
                lineClamp: 3,
              }}
            >
              {clamp(description, 110)}
            </div>
            <div
              tw="flex items-end justify-between"
              style={{
                flexGrow: 1,
                flexShrink: 0,
                flexBasis: "auto",
                marginTop: 28,
              }}
            >
              <div tw="flex items-center">
                <Icons.logo
                  height={28}
                  style={{ marginRight: 10 }}
                  width={28}
                />
                <div
                  tw="flex"
                  style={{
                    fontFamily: "Geist Mono",
                    fontSize: 22,
                    color: "#0b1b3a",
                  }}
                >
                  ui/topia
                </div>
              </div>
              <svg
                fill="none"
                height={28}
                stroke="#0b1b3a"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
                width={28}
              >
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 628,
      fonts,
    },
  );
}
