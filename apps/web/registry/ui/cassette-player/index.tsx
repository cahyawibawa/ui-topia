"use client";

/**
 * Adapted from the cassette player lab on dqnamo's site
 * (https://www.dqnamo.com/lab/cassette-player). Audio courtesy of NASA:
 * https://www.nasa.gov/historical-sounds/
 */

import { Slider } from "@base-ui-components/react/slider";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type ComponentPropsWithRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** where the default clip is hosted, so an installed copy works before you add your own */
const HOSTED = "https://uitopia.vercel.app/audio";
const DEFAULT_AUDIO_SOURCE = `${HOSTED}/one-small-step.mp3`;
const DEFAULT_CAPTION_TRACKS = [
  {
    default: true,
    label: "English",
    src: `${HOSTED}/one-small-step.vtt`,
    srcLang: "en",
  },
] as const;
const DEFAULT_TRACK_TITLE = "One Small Step";
const DEFAULT_VOLUME = 0.78;

const REEL_SPOKES = [0, 60, 120, 180, 240, 300] as const;
const TAPE_WINDOW_DIVIDERS = [0, 1, 2, 3, 4] as const;
const MIN_REWIND_DURATION = 220;
const MAX_REWIND_DURATION = 1000;

const CASSETTE_TEXTURE =
  "url(\"data:image/svg+xml,%3Csvg width='180' height='180' viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.92' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const BUTTON_CLASSES =
  "relative grid aspect-square cursor-pointer place-items-center rounded-full border text-neutral-50 outline-none transition-[background-color,opacity,scale] duration-150 ease-out focus-visible:ring-[3px] focus-visible:ring-white/60 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 pointer-coarse:after:absolute pointer-coarse:after:-inset-1 motion-reduce:duration-[0.01ms]";

const KEY_CLASSES =
  "w-[clamp(24px,6.5cqw,32px)] border-neutral-500 bg-neutral-600 shadow-[0_2px_5px_rgb(0_0_0/0.28),inset_0_1px_0_rgb(255_255_255/0.2)] hover:bg-neutral-500";

export type CassetteCaptionTrack = {
  default?: boolean;
  label: string;
  src: string;
  srcLang: string;
};

export type CassettePlayerProps = Omit<
  ComponentPropsWithRef<"section">,
  "children"
> & {
  /** the small line above the title */
  archiveLabel?: string;
  audioSrc?: string;
  captionTracks?: readonly CassetteCaptionTrack[];
  /** set when the audio and captions come from another origin that sends CORS headers. The hosted default sets it for you. */
  crossOrigin?: "anonymous" | "use-credentials";
  /** the number set small under the side label */
  catalogueNumber?: string;
  /** 0 to 1 */
  initialVolume?: number;
  loop?: boolean;
  onPlaybackChange?: (isPlaying: boolean) => void;
  onPlaybackError?: (error: unknown) => void;
  preload?: "auto" | "metadata" | "none";
  sideLabel?: string;
  trackTitle?: string;
};

function easeInOutCubic(progress: number) {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) {
    return "0:00";
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "PT0S";
  }
  return `PT${Math.floor(seconds)}S`;
}

function normalizeVolume(volume: number) {
  return Number.isFinite(volume)
    ? Math.min(Math.max(volume, 0), 1)
    : DEFAULT_VOLUME;
}

/** a play() that a pause, a load or a new source cuts short rejects with this, and is no fault */
const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

/** a reel hub: six teeth that turn with the tape. Its size is a share of the window's height */
function Reel({ className }: { className: string }) {
  return (
    <div
      className={cn(
        "-translate-x-1/2 -translate-y-1/2 absolute top-1/2 z-3 aspect-square w-[78cqh]",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        className="motion-reduce:!rotate-0 absolute inset-0 origin-center rotate-[var(--reel-rotation)] rounded-full will-change-transform"
        viewBox="0 0 100 100"
      >
        <circle className="fill-neutral-50" cx="50" cy="50" r="48" />
        {REEL_SPOKES.map((spokeRotation) => (
          <path
            className="fill-[#1b1a18] stroke-[#11100f] [filter:drop-shadow(0_1px_1px_rgb(0_0_0/0.32))] [stroke-linejoin:round] [stroke-width:1.25]"
            d="M46 3h8v9a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z"
            key={spokeRotation}
            transform={`rotate(${spokeRotation} 50 50)`}
          />
        ))}
        <circle
          className="fill-none stroke-[#1b1a18] [stroke-width:3]"
          cx="50"
          cy="50"
          r="48"
        />
      </svg>
    </div>
  );
}

function Screw({ className }: { className: string }) {
  const slot =
    "absolute top-1/2 right-[18%] left-[18%] h-[14%] -translate-y-1/2 rounded-full bg-[#1d1d1b] shadow-[inset_0_1px_1px_rgb(0_0_0/0.82),0_1px_rgb(255_255_255/0.1)]";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute z-3 aspect-square w-[3.3%] rounded-full border border-[#060606] bg-[radial-gradient(circle_at_36%_30%,#5f5f5c,#30302e_48%,#171716_78%)] shadow-[inset_0_1px_1px_rgb(255_255_255/0.26),0_1px_1px_rgb(0_0_0/0.38)]",
        className,
      )}
    >
      <span className={cn(slot, "rotate-45")} />
      <span className={cn(slot, "-rotate-45")} />
    </div>
  );
}

/** a swap that fades, shrinks and blurs, so a pause key becomes a play key rather than snapping */
function Swap({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        className="grid place-items-center"
        exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
        initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
        key={id}
        transition={{ type: "spring", duration: 0.3, bounce: 0 }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

export default function CassettePlayer({
  archiveLabel = "Archive 11",
  audioSrc = DEFAULT_AUDIO_SOURCE,
  captionTracks,
  catalogueNumber = "200769",
  className,
  crossOrigin,
  initialVolume = DEFAULT_VOLUME,
  loop = true,
  onPlaybackChange,
  onPlaybackError,
  preload = "metadata",
  ref,
  sideLabel = "Side A",
  trackTitle,
  ...sectionProps
}: CassettePlayerProps) {
  const resolvedCaptionTracks =
    captionTracks ??
    (audioSrc === DEFAULT_AUDIO_SOURCE ? DEFAULT_CAPTION_TRACKS : []);
  const resolvedTrackTitle =
    trackTitle ??
    (audioSrc === DEFAULT_AUDIO_SOURCE
      ? DEFAULT_TRACK_TITLE
      : "Untitled track");

  const audioRef = useRef<HTMLAudioElement>(null);
  const cassetteRef = useRef<HTMLDivElement>(null);
  const durationRef = useRef(0);
  const isPlayingRef = useRef(false);
  const previousSourceRef = useRef(audioSrc);
  const rewindAnimationRef = useRef<number | null>(null);
  /** where the rewind has got to, since state can lag the last frame */
  const rewindTimeRef = useRef(0);
  const resumeAfterRewindRef = useRef(false);
  const resumeAfterScrubRef = useRef(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [volume, setVolume] = useState(() => normalizeVolume(initialVolume));
  const [previousVolume, setPreviousVolume] = useState(() =>
    normalizeVolume(initialVolume),
  );

  /** the reels and the tape packs are written straight to custom properties, so they never wait on a render */
  const updatePlaybackVisuals = useCallback((time: number) => {
    const cassette = cassetteRef.current;
    if (!cassette) {
      return;
    }
    const mediaDuration = durationRef.current;
    const progress =
      mediaDuration > 0 ? Math.min(Math.max(time / mediaDuration, 0), 1) : 0;
    cassette.style.setProperty("--reel-rotation", `${(time * 300) % 360}deg`);
    cassette.style.setProperty("--left-tape-scale", `${1 - progress * 0.4}`);
    cassette.style.setProperty("--right-tape-scale", `${0.6 + progress * 0.4}`);
  }, []);

  const reportPlaybackError = useCallback(
    (error: unknown, message: string) => {
      setPlaybackError(message);
      onPlaybackError?.(error);
    },
    [onPlaybackError],
  );

  const updatePlaybackState = useCallback(
    (nextIsPlaying: boolean) => {
      if (isPlayingRef.current === nextIsPlaying) {
        return;
      }
      isPlayingRef.current = nextIsPlaying;
      setIsPlaying(nextIsPlaying);
      onPlaybackChange?.(nextIsPlaying);
    },
    [onPlaybackChange],
  );

  const updateMediaDuration = useCallback(
    (audio: HTMLAudioElement) => {
      const nextDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
      durationRef.current = nextDuration;
      setDuration(nextDuration);
      updatePlaybackVisuals(audio.currentTime);
    },
    [updatePlaybackVisuals],
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio && audio.readyState >= 1) {
      updateMediaDuration(audio);
    }
  }, [updateMediaDuration]);

  // a new source is a new tape: stop, rewind to the start and forget the old length
  useEffect(() => {
    if (previousSourceRef.current === audioSrc) {
      return;
    }
    previousSourceRef.current = audioSrc;
    if (rewindAnimationRef.current !== null) {
      window.cancelAnimationFrame(rewindAnimationRef.current);
      rewindAnimationRef.current = null;
    }
    const audio = audioRef.current;
    audio?.pause();
    audio?.load();
    durationRef.current = 0;
    resumeAfterRewindRef.current = false;
    resumeAfterScrubRef.current = false;
    setCurrentTime(0);
    setDuration(0);
    updatePlaybackState(false);
    setPlaybackError(null);
    updatePlaybackVisuals(0);
  }, [audioSrc, updatePlaybackState, updatePlaybackVisuals]);

  // `timeupdate` fires a few times a second, which makes a reel step. A frame loop turns it smoothly.
  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    let animationFrameId = 0;
    function syncPlaybackFrame() {
      const audio = audioRef.current;
      if (!audio || audio.paused) {
        return;
      }
      updatePlaybackVisuals(audio.currentTime);
      setCurrentTime(audio.currentTime);
      animationFrameId = window.requestAnimationFrame(syncPlaybackFrame);
    }
    animationFrameId = window.requestAnimationFrame(syncPlaybackFrame);
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [isPlaying, updatePlaybackVisuals]);

  useEffect(
    () => () => {
      if (rewindAnimationRef.current !== null) {
        window.cancelAnimationFrame(rewindAnimationRef.current);
      }
    },
    [],
  );

  function cancelRewind() {
    if (rewindAnimationRef.current === null) {
      return;
    }
    window.cancelAnimationFrame(rewindAnimationRef.current);
    rewindAnimationRef.current = null;
    resumeAfterRewindRef.current = false;
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = rewindTimeRef.current;
      setCurrentTime(rewindTimeRef.current);
      updatePlaybackVisuals(rewindTimeRef.current);
    }
  }

  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    cancelRewind();
    if (audio.paused) {
      try {
        await audio.play();
      } catch (error) {
        if (isAbort(error)) {
          return;
        }
        updatePlaybackState(false);
        reportPlaybackError(
          error,
          "Playback could not start. Check the audio source and try again.",
        );
      }
    } else {
      audio.pause();
    }
  }

  /** the tape winds back over a time that grows with how far there is to go, then plays on if it was playing */
  function restart() {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    const audioElement = audio;
    if (rewindAnimationRef.current !== null) {
      window.cancelAnimationFrame(rewindAnimationRef.current);
    }
    resumeAfterRewindRef.current =
      resumeAfterRewindRef.current || !audioElement.paused;
    if (!audioElement.paused) {
      audioElement.pause();
    }
    const rewindFrom = currentTime;
    const shouldReduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    function finishRewind() {
      rewindAnimationRef.current = null;
      audioElement.currentTime = 0;
      setCurrentTime(0);
      updatePlaybackVisuals(0);
      const shouldResume = resumeAfterRewindRef.current;
      resumeAfterRewindRef.current = false;
      if (shouldResume) {
        audioElement.play().catch((error) => {
          if (isAbort(error)) {
            return;
          }
          updatePlaybackState(false);
          reportPlaybackError(
            error,
            "Playback could not resume after restarting the track.",
          );
        });
      }
    }

    if (rewindFrom <= 0 || shouldReduceMotion) {
      finishRewind();
      return;
    }

    const rewindDistance =
      duration > 0 ? Math.min(Math.max(rewindFrom / duration, 0), 1) : 1;
    const rewindDuration =
      MIN_REWIND_DURATION +
      (MAX_REWIND_DURATION - MIN_REWIND_DURATION) * rewindDistance;
    const startedAt = performance.now();

    function animateRewind(now: number) {
      const linearProgress = Math.min((now - startedAt) / rewindDuration, 1);
      const nextTime = rewindFrom * (1 - easeInOutCubic(linearProgress));
      rewindTimeRef.current = nextTime;
      updatePlaybackVisuals(nextTime);
      setCurrentTime(nextTime);
      if (linearProgress < 1) {
        rewindAnimationRef.current =
          window.requestAnimationFrame(animateRewind);
        return;
      }
      finishRewind();
    }

    rewindAnimationRef.current = window.requestAnimationFrame(animateRewind);
  }

  function seek(nextTime: number) {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    cancelRewind();
    const clampedTime = Math.min(Math.max(nextTime, 0), durationRef.current);
    audio.currentTime = clampedTime;
    setCurrentTime(clampedTime);
    updatePlaybackVisuals(clampedTime);
  }

  // a drag pauses the tape and lets it go again on release, as a hand on the reel would
  function startScrubbing() {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    cancelRewind();
    resumeAfterScrubRef.current = !audio.paused;
    if (!audio.paused) {
      audio.pause();
    }
  }

  async function finishScrubbing() {
    const audio = audioRef.current;
    const shouldResume = resumeAfterScrubRef.current;
    resumeAfterScrubRef.current = false;
    if (!audio || !shouldResume) {
      return;
    }
    try {
      await audio.play();
    } catch (error) {
      if (isAbort(error)) {
        return;
      }
      updatePlaybackState(false);
      reportPlaybackError(
        error,
        "Playback could not resume after seeking the track.",
      );
    }
  }

  /** an arrow moves a second, since the bar's own step is fine enough for the pointer and no use to a key */
  function stepWithArrows(event: React.KeyboardEvent) {
    const direction =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? -1
          : 0;
    if (direction === 0 || duration <= 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    seek(currentTime + direction);
  }

  function changeVolume(nextVolume: number) {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    const normalizedVolume = normalizeVolume(nextVolume);
    audio.volume = normalizedVolume;
    setVolume(normalizedVolume);
    if (normalizedVolume > 0) {
      setPreviousVolume(normalizedVolume);
    }
  }

  function toggleMute() {
    changeVolume(volume === 0 ? previousVolume || DEFAULT_VOLUME : 0);
  }

  return (
    <section
      aria-label={`${resolvedTrackTitle} audio player`}
      {...sectionProps}
      className={cn("w-full max-w-[530px] text-foreground", className)}
      ref={ref}
    >
      {/* Caption tracks are supplied through the public captionTracks prop. */}
      {/* biome-ignore lint/a11y/useMediaCaption: Dynamic tracks support reusable media sources and languages. */}
      <audio
        crossOrigin={
          crossOrigin ??
          (audioSrc === DEFAULT_AUDIO_SOURCE ? "anonymous" : undefined)
        }
        loop={loop}
        onDurationChange={(event) => updateMediaDuration(event.currentTarget)}
        onEnded={() => {
          updatePlaybackState(false);
        }}
        onError={(event) => {
          reportPlaybackError(
            event.currentTarget.error,
            "This audio track could not be loaded.",
          );
        }}
        onLoadedMetadata={(event) => {
          updateMediaDuration(event.currentTarget);
          setPlaybackError(null);
        }}
        onPause={() => {
          updatePlaybackState(false);
        }}
        onPlay={() => {
          updatePlaybackState(true);
          setPlaybackError(null);
        }}
        onTimeUpdate={(event) => {
          setCurrentTime(event.currentTarget.currentTime);
          updatePlaybackVisuals(event.currentTarget.currentTime);
        }}
        preload={preload}
        ref={audioRef}
        src={audioSrc}
      >
        {resolvedCaptionTracks.map((captionTrack) => (
          <track
            default={captionTrack.default}
            key={`${captionTrack.srcLang}-${captionTrack.src}`}
            kind="captions"
            label={captionTrack.label}
            src={captionTrack.src}
            srcLang={captionTrack.srcLang}
          />
        ))}
      </audio>

      {/* the case is a dark object in either theme, so it keeps its own colours. The label is paper, and follows the theme. */}
      <div
        className="relative aspect-[1.58] w-full overflow-hidden rounded-[18px] border border-[#050505] bg-[linear-gradient(165deg,#373735_0%,#20201f_52%,#0e0e0d_100%)] shadow-[0_28px_48px_rgb(0_0_0/0.24),0_8px_16px_rgb(0_0_0/0.18),inset_0_2px_1px_rgb(255_255_255/0.2),inset_0_-3px_3px_rgb(0_0_0/0.74)] [--left-tape-scale:1] [--reel-rotation:0deg] [--right-tape-scale:0.6] [container-type:inline-size] max-[560px]:rounded-xl"
        ref={cassetteRef}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-[13px] border border-white/[0.12] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.62)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-100 mix-blend-multiply"
          style={{ backgroundImage: CASSETTE_TEXTURE }}
        />
        <Screw className="top-[4%] left-[2.53%]" />
        <Screw className="top-[4%] right-[2.53%]" />
        <Screw className="bottom-[4%] left-[2.53%]" />
        <Screw className="right-[2.53%] bottom-[4%]" />

        <div className="absolute top-[9.5%] right-[8.5%] bottom-[24%] left-[8.5%] z-1 overflow-clip rounded-[9px] border-4 border-transparent bg-card text-card-foreground shadow-[inset_0_0_12px_rgb(92_74_49/0.12)] [container-type:inline-size] [overflow-clip-margin:border-box] max-[560px]:rounded-md dark:bg-secondary">
          <div className="relative z-2 mx-4 mt-4 flex items-stretch justify-between">
            <div className="grid min-w-0 content-between gap-y-2">
              <span className="relative z-2 flex items-baseline justify-between font-bold font-mono text-[clamp(8px,2.5cqw,11px)] text-card-foreground/85 uppercase leading-none tracking-[0.12em]">
                {archiveLabel}
              </span>
              <span className="relative z-2 block truncate font-sans font-semibold text-[clamp(12px,4.6cqw,20px)] leading-none tracking-[-0.04em]">
                {resolvedTrackTitle}
              </span>
            </div>
            <div className="ml-2 grid shrink-0 content-between justify-items-end gap-y-2 font-bold font-mono uppercase leading-none">
              <span className="rounded-full bg-primary px-[7px] py-1 text-[clamp(8px,2.5cqw,11px)] text-primary-foreground tracking-[0.08em]">
                {sideLabel}
              </span>
              <span className="font-mono text-[clamp(7px,2.2cqw,10px)] text-card-foreground/70 tracking-[0.08em]">
                {catalogueNumber}
              </span>
            </div>
          </div>

          <div className="relative mt-4 h-[34%] max-[560px]:h-[31%]">
            <div
              aria-hidden="true"
              className="-inset-x-1 -translate-y-1/2 absolute top-1/2 grid h-[58%] grid-rows-3 gap-y-1"
            >
              <span className="bg-success" />
              <span className="bg-[color-mix(in_oklab,var(--success),var(--info))]" />
              <span className="bg-info" />
            </div>
            <div className="absolute inset-x-[17.5%] inset-y-0 z-3 overflow-hidden rounded-full bg-[#1b1a18] bg-[linear-gradient(rgb(255_255_255/0.13),transparent_45%)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--card)_50%,transparent),inset_0_3px_8px_rgb(0_0_0/0.58)] [container-type:size]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-25 mix-blend-multiply"
                style={{ backgroundImage: CASSETTE_TEXTURE }}
              />
              {/* the tape window: two packs of tape, one growing as the other shrinks */}
              <div
                aria-hidden="true"
                className="absolute top-[12%] right-[28%] bottom-[12%] left-[28%] z-2 flex items-center justify-evenly overflow-hidden rounded-[3px] border-2 border-[#11100f] bg-[#393631] bg-[linear-gradient(to_bottom,rgb(255_255_255/0.1),transparent_42%)] shadow-[inset_0_3px_6px_rgb(0_0_0/0.72),0_0_0_2px_rgb(255_255_255/0.08)]"
              >
                <span className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-[calc(50cqh-28cqw)] aspect-square h-[360%] scale-[var(--left-tape-scale)] rounded-full border border-[#0d0a08] bg-[repeating-radial-gradient(circle,#050505_0_2px,#171717_2px_4px)] shadow-[inset_0_0_5px_rgb(0_0_0/0.7),0_1px_2px_rgb(0_0_0/0.5)] will-change-transform" />
                <span className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-[calc(72cqw-50cqh)] aspect-square h-[360%] scale-[var(--right-tape-scale)] rounded-full border border-[#0d0a08] bg-[repeating-radial-gradient(circle,#050505_0_2px,#171717_2px_4px)] shadow-[inset_0_0_5px_rgb(0_0_0/0.7),0_1px_2px_rgb(0_0_0/0.5)] will-change-transform" />
                {TAPE_WINDOW_DIVIDERS.map((divider) => (
                  <span
                    className="relative z-1 h-[42%] w-0.5 bg-[rgb(224_215_195/0.28)]"
                    key={divider}
                  />
                ))}
              </div>
              <Reel className="left-[50cqh]" />
              <Reel className="left-[calc(100%-50cqh)]" />
            </div>
          </div>

          <div className="absolute right-4 bottom-4 left-4 z-5 grid gap-y-1.5">
            <Slider.Root
              disabled={duration <= 0}
              largeStep={Math.min(Math.max(duration / 10, 1), 10)}
              max={Math.max(duration, 0.01)}
              min={0}
              onValueChange={(value) => seek(value as number)}
              onValueCommitted={finishScrubbing}
              step={0.01}
              thumbAlignment="edge"
              value={Math.min(currentTime, Math.max(duration, 0.01))}
            >
              <Slider.Control
                className="flex h-6 w-full cursor-pointer touch-none items-center data-disabled:cursor-default"
                onPointerCancel={finishScrubbing}
                onKeyDownCapture={stepWithArrows}
                onPointerDown={(event) => {
                  // only a primary press scrubs. A right click opens a menu and never commits.
                  if (event.button === 0) {
                    startScrubbing();
                  }
                }}
              >
                <Slider.Track className="relative h-[3px] w-full translate-y-0.5 rounded-full bg-card-foreground/25">
                  <Slider.Indicator className="h-full rounded-full bg-card-foreground" />
                  <Slider.Thumb
                    aria-label={`Seek through ${resolvedTrackTitle}`}
                    className="size-[13px] rounded-full border-2 border-card bg-white shadow-[0_1px_4px_rgb(37_33_29/0.38)] outline-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-offset-[3px]"
                    getAriaValueText={(_formattedValue, value) =>
                      `${formatTime(value)} of ${formatTime(duration)}`
                    }
                  />
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
            <div className="relative z-2 flex items-baseline justify-between font-normal font-sans text-xs tabular-nums leading-4">
              <span>
                <span className="sr-only">Elapsed time </span>
                <time dateTime={formatDuration(currentTime)}>
                  {formatTime(currentTime)}
                </time>
              </span>
              <span>
                <span className="sr-only">Total time </span>
                <time dateTime={formatDuration(duration)}>
                  {formatTime(duration)}
                </time>
              </span>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="-inset-1 pointer-events-none absolute z-10 rounded-[inherit] border-4 border-card/50"
          />
        </div>

        <div className="absolute right-[27%] bottom-[3.5%] left-[27%] z-4 grid h-[16%] grid-cols-[1fr_auto_1fr] place-items-center gap-x-[clamp(6px,1.5cqw,10px)] bg-[#63635e]/20 px-[12%] shadow-[inset_0_3px_8px_rgb(0_0_0/0.5)] [clip-path:polygon(13%_0,87%_0,100%_100%,0_100%)]">
          <button
            aria-label="Restart track"
            className={cn(BUTTON_CLASSES, KEY_CLASSES)}
            disabled={currentTime <= 0}
            onClick={restart}
            type="button"
          >
            <RotateCcw aria-hidden className="size-4" strokeWidth={2.25} />
          </button>
          <button
            aria-label={
              isPlaying
                ? `Pause ${resolvedTrackTitle}`
                : `Play ${resolvedTrackTitle}`
            }
            className={cn(
              BUTTON_CLASSES,
              "w-[clamp(30px,8.2cqw,43px)] border-neutral-300/50 bg-neutral-500 shadow-[0_3px_8px_rgb(0_0_0/0.32),inset_0_1px_0_rgb(255_255_255/0.25)] hover:bg-neutral-400",
            )}
            onClick={togglePlayback}
            type="button"
          >
            <Swap id={isPlaying ? "pause" : "play"}>
              {isPlaying ? (
                <Pause
                  aria-hidden
                  className="size-[18px]"
                  fill="currentColor"
                />
              ) : (
                // a triangle's weight sits left of its box, so it is nudged right to look centred
                <Play
                  aria-hidden
                  className="size-[18px] translate-x-px"
                  fill="currentColor"
                />
              )}
            </Swap>
          </button>
          <button
            aria-label={volume === 0 ? "Unmute" : "Mute"}
            className={cn(BUTTON_CLASSES, KEY_CLASSES)}
            onClick={toggleMute}
            type="button"
          >
            <Swap id={volume === 0 ? "muted" : "sound"}>
              {volume === 0 ? (
                <VolumeX aria-hidden className="size-4" strokeWidth={2.25} />
              ) : (
                <Volume2 aria-hidden className="size-4" strokeWidth={2.25} />
              )}
            </Swap>
          </button>
        </div>
      </div>
      {playbackError ? (
        <p
          className="mt-3 text-center text-destructive-foreground text-sm"
          role="alert"
        >
          {playbackError}
        </p>
      ) : null}
    </section>
  );
}
