"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { clock } from "@/lib/format";
import type { Lesson } from "@/lib/types";

type YTPlayer = {
  playVideo(): void; pauseVideo(): void; seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number; setPlaybackRate(rate: number): void; destroy(): void;
};
type YTNamespace = { Player: new (element: HTMLElement, options: object) => YTPlayer };
declare global {
  interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void }
}

let api: Promise<YTNamespace> | undefined;
function loadApi(): Promise<YTNamespace> {
  api ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      api = undefined;
      script.remove();
      reject(new Error("blocked"));
    };
    document.head.append(script);
  });
  return api;
}

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
/** Stop just short of the end, before YouTube can show its end screen. */
const EARLY = 0.4;

export type PlayerHandle = { playFrom(seconds: number): void; pause(): void };

/** Plays one lesson. Its scrubber covers the lesson only, never the whole video. */
export function Player({ ref, lesson, from, captions, onCaptions, onProgress, onPlay, onEnd }: {
  ref: Ref<PlayerHandle>;
  lesson: Lesson;
  from: number;
  captions: boolean;
  onCaptions: (on: boolean) => void;
  /** Called about four times a second while playing: position, and seconds watched since the last call. */
  onProgress: (at: number, watched: number) => void;
  onPlay: () => void;
  onEnd: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(from);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState("");
  const { videoId, start, end } = lesson;

  // Handlers change every render; the player is built once.
  const live = useRef({ from, onProgress, onPlay, onEnd });
  useEffect(() => {
    live.current = { from, onProgress, onPlay, onEnd };
  });

  useEffect(() => {
    let gone = false;
    const mount = document.createElement("div");
    const container = host.current!;
    container.append(mount);
    loadApi().then(
      (YT) => {
        if (gone) return;
        const created = new YT.Player(mount, {
          videoId, width: "100%", height: "100%", host: "https://www.youtube-nocookie.com",
          playerVars: {
            start: Math.floor(live.current.from), controls: 0, rel: 0, modestbranding: 1, playsinline: 1,
            disablekb: 1, fs: 0, iv_load_policy: 3, origin: window.location.origin,
            ...(captions && { cc_load_policy: 1 }),
          },
          events: {
            onReady: () => {
              if (gone) return;
              player.current = created;
              setReady(true);
            },
            onStateChange: ({ data }: { data: number }) => {
              if (gone) return;
              setPlaying(data === 1 || data === 3);
              if (data === 1) live.current.onPlay();
              if (data === 0) live.current.onEnd();
            },
            onError: ({ data }: { data: number }) => {
              if (gone) return;
              setError(data === 101 || data === 150
                ? "The creator doesn’t allow this video to play outside YouTube."
                : "This video is private, removed or not playing right now.");
            },
          },
        });
      },
      () => !gone && setError("The YouTube player didn’t load. Check your connection or ad blocker, then reload."),
    );
    return () => {
      gone = true;
      player.current?.destroy();
      player.current = null;
      container.replaceChildren();
      setReady(false);
      setPlaying(false);
    };
  }, [videoId, captions]);

  useEffect(() => {
    if (!playing) return;
    let last: number | undefined;
    const timer = setInterval(() => {
      const now = player.current?.getCurrentTime();
      if (now === undefined) return;
      const step = last === undefined ? 0 : now - last;
      last = now;
      setAt(now);
      // A jump is not watching. At double speed a slow tick still stays under 3 seconds.
      live.current.onProgress(now, step > 0 && step < 3 ? step : 0);
      if (now >= end - EARLY) {
        player.current?.pauseVideo();
        live.current.onEnd();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [playing, end]);

  const seek = (seconds: number) => {
    const target = Math.min(Math.max(seconds, start), end - 1);
    player.current?.seekTo(target, true);
    setAt(target);
  };

  useImperativeHandle(ref, () => ({
    playFrom(seconds) {
      seek(seconds);
      player.current?.playVideo();
    },
    pause: () => player.current?.pauseVideo(),
  }));

  return (
    <div className="player" ref={stage}>
      <div className="screen" ref={host} />
      {error && (
        <p className="player-error" role="alert">
          {error} <a href={`https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(start)}s`}>Open it on YouTube</a>
        </p>
      )}
      <div className="controls">
        <button
          type="button" className="btn" disabled={!ready}
          onClick={() => (playing ? player.current?.pauseVideo() : player.current?.playVideo())}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={() => seek(at - 10)}>Back 10 s</button>
        <input
          type="range" min={0} max={Math.floor(end - start)} step={1} value={Math.floor(at - start)} disabled={!ready}
          aria-label="Position in the lesson" aria-valuetext={`${clock(at - start)} of ${clock(end - start)}`}
          onChange={(event) => seek(start + Number(event.target.value))}
        />
        <span className="num">{clock(at - start)} / {clock(end - start)}</span>
        <label>
          <span className="visually-hidden">Speed</span>
          <select
            value={rate}
            disabled={!ready}
            onChange={(event) => {
              setRate(Number(event.target.value));
              player.current?.setPlaybackRate(Number(event.target.value));
            }}
          >
            {RATES.map((r) => <option key={r} value={r}>{r}×</option>)}
          </select>
        </label>
        <label className="switch">
          <input type="checkbox" checked={captions} onChange={(event) => { setRate(1); onCaptions(event.target.checked); }} />
          Captions
        </label>
        <button type="button" className="btn" onClick={() => {
          if (document.fullscreenElement) void document.exitFullscreen();
          else void stage.current?.requestFullscreen?.();
        }}>Full screen</button>
      </div>
    </div>
  );
}
