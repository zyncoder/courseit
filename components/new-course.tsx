"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { duration, plural } from "@/lib/format";
import { planDays } from "@/lib/plan";
import { addCourse, useStore } from "@/lib/store";
import type { BuildEvent, CourseDraft, Cut } from "@/lib/types";
import { parseYouTubeUrl } from "@/lib/youtube-url";
import { MinutesField } from "./minutes-field";
import { PlanTable } from "./plan-table";
import { UrlForm } from "./url-form";

const CUTS: Record<Cut, string> = {
  chapters: "Cut at the creator’s own chapters.",
  topics: "This video has no chapters, so lessons were cut where the topic changes in the transcript.",
  even: "This video has no chapters and its topics couldn’t be read, so it is cut into even parts.",
  videos: "Each video is a lesson. Videos over 40 minutes are cut into several.",
};

async function build(url: string, signal: AbortSignal, onEvent: (event: BuildEvent) => void) {
  const response = await fetch("/api/course", {
    method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ url }),
  });
  if (!response.ok || !response.body) {
    const { message } = await response.json().catch(() => ({}));
    throw new Error(message);
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  let last: BuildEvent | undefined;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop()!;
    for (const line of lines) onEvent((last = JSON.parse(line)));
  }
  if (!last || last.type === "stage") throw new Error("The connection dropped before the course was ready.");
}

export function NewCourse({ url }: { url: string }) {
  const router = useRouter();
  const store = useStore();
  const source = parseYouTubeUrl(url);
  const existing = store?.courses.find((course) => course.id === source?.id);
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState("Reading the link");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<CourseDraft>();
  const [minutes, setMinutes] = useState(60);
  const shouldBuild = !!store && !!source && !existing;

  useEffect(() => {
    if (!shouldBuild) return;
    const abort = new AbortController();
    // Deferred, so an effect that is undone at once never reaches the server.
    const timer = setTimeout(() => {
      build(url, abort.signal, (event) => {
        if (event.type === "stage") setStage(event.text);
        else if (event.type === "course") setDraft(event.course);
        else setError(event.message);
      }).catch((cause: Error) => {
        if (!abort.signal.aborted) setError(cause.message || "The course could not be built. Try again.");
      });
    });
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [url, attempt, shouldBuild]);

  if (!source) {
    return (
      <div className="narrow">
        <h1>{url ? "That link won’t work" : "Start a course"}</h1>
        <p>Use the address of a YouTube video, or of a public playlist.</p>
        <UrlForm initial={url} />
      </div>
    );
  }
  if (existing && !draft) {
    return (
      <div className="narrow">
        <h1>You already have this course</h1>
        <p>{existing.title}</p>
        <p><Link className="btn btn--primary" href={`/course/${existing.id}`}>Open the course</Link></p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="narrow">
        <h1>No course yet</h1>
        <p role="alert">{error}</p>
        <p className="actions">
          <button type="button" className="btn btn--primary" onClick={() => { setError(""); setStage("Reading the link"); setAttempt(attempt + 1); }}>Try again</button>
          <Link className="btn" href="/">Use another link</Link>
        </p>
      </div>
    );
  }
  if (!draft) {
    return (
      <div className="narrow">
        <h1>Making your course</h1>
        <p role="status">{stage}…</p>
        <progress className="busy keep-motion" aria-label="Making your course" />
        <p className="caption">Usually seconds. A long video without chapters can take a few minutes.</p>
      </div>
    );
  }

  const days = planDays(draft.lessons, minutes);
  const seconds = draft.lessons.reduce((sum, l) => sum + l.end - l.start, 0);
  return (
    <div className="setup">
      <div>
        <h1>{draft.title}</h1>
        <p className="caption">{draft.author && `By ${draft.author}. `}{duration(seconds)} of video. {CUTS[draft.cut]}</p>
        {source.kind === "playlist" && source.videoId && (
          <p><Link href={`/new?url=${encodeURIComponent(`https://youtu.be/${source.videoId}`)}`}>Use only the video you pasted</Link></p>
        )}
        <MinutesField value={minutes} onChange={setMinutes} exact />
        <p className="outcome" aria-live="polite">{plural(draft.lessons.length, "lesson")} in {plural(days.length, "day")}</p>
        <button
          type="button" className="btn btn--primary"
          onClick={() => { addCourse(draft, minutes); router.push(`/course/${draft.id}`); }}
        >
          Start this course
        </button>
      </div>
      <div className="sheet"><PlanTable days={days} titles={draft.lessons.map((l) => l.title)} /></div>
    </div>
  );
}
