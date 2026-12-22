"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { parseYouTubeUrl } from "@/lib/youtube-url";

export function UrlForm({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  return (
    <form
      action="/new"
      className="url-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const url = input.current!.value;
        if (!parseYouTubeUrl(url)) {
          setError(url.trim() ? "That isn’t a YouTube video or playlist link." : "Paste a YouTube link first.");
          input.current!.focus();
          return;
        }
        router.push(`/new?url=${encodeURIComponent(url.trim())}`);
      }}
    >
      <label htmlFor="url">YouTube video or playlist link</label>
      <div className="url-row">
        <input
          ref={input} id="url" name="url" type="url" inputMode="url" autoComplete="off" defaultValue={initial}
          placeholder="https://www.youtube.com/watch?v=…" aria-invalid={!!error} aria-describedby="url-help"
          onChange={() => error && setError("")}
        />
        <button type="submit" className="btn btn--primary">Make it a course</button>
      </div>
      <p id="url-help" className="help" role="status" data-error={!!error || undefined}>{error}</p>
    </form>
  );
}
