"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { cassettePlayerScript } from "@/components/docs/demo-scripts";
import CassettePlayer from "@/registry/ui/cassette-player";

/** The player has no stage of its own, so the demo sets it on one and centres it. The docs serve the clip from `/audio` so the page works before a deploy. */
export function CassettePlayerDemo() {
  return (
    <DemoPlayer script={cassettePlayerScript} slug="cassette-player">
      <div className="grid place-items-center rounded-2xl border bg-muted/40 px-4 py-12 sm:px-10 sm:py-16">
        <CassettePlayer
          audioSrc="/audio/one-small-step.mp3"
          captionTracks={[
            {
              default: true,
              label: "English",
              src: "/audio/one-small-step.vtt",
              srcLang: "en",
            },
          ]}
          trackTitle="One Small Step"
        />
      </div>
    </DemoPlayer>
  );
}
