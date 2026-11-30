"use client";

import { DemoPlayer } from "@/components/docs/demo-player";
import { cassettePlayerScript } from "@/components/docs/demo-scripts";
import CassettePlayer from "@/registry/ui/cassette-player";

/** The docs serve the clip from `/audio` so the page works before a deploy. */
export function CassettePlayerDemo() {
  return (
    <DemoPlayer script={cassettePlayerScript} slug="cassette-player">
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
    </DemoPlayer>
  );
}
