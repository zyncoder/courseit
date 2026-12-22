import { buildCourse } from "@/lib/build-course";
import type { BuildEvent } from "@/lib/types";
import { YouTubeError } from "@/lib/youtube";
import { parseYouTubeUrl } from "@/lib/youtube-url";

export const maxDuration = 300;

/** Streams one JSON event per line, so the page can say what is happening. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const source = typeof body?.url === "string" ? parseYouTubeUrl(body.url) : null;
  if (!source) return Response.json({ message: "That isn’t a YouTube video or playlist link." }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: BuildEvent) => {
        // The learner may have left. Nothing is waiting for the event then.
        if (!request.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        send({ type: "course", course: await buildCourse(source, (text) => send({ type: "stage", text })) });
      } catch (error) {
        console.error("course failed", source, error);
        const message = error instanceof YouTubeError ? error.message : "The course could not be built. Try again.";
        send({ type: "error", message });
      }
      if (!request.signal.aborted) controller.close();
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
