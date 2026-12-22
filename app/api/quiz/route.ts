import { z } from "zod";
import { toWindows } from "@/lib/chapters";
import { isConfigured, writeQuiz } from "@/lib/claude";
import type { QuizResult } from "@/lib/types";
import { getCaptions, YouTubeError } from "@/lib/youtube";
import { VIDEO_ID } from "@/lib/youtube-url";

export const maxDuration = 120;

const Body = z
  .object({
    videoId: z.string().regex(VIDEO_ID),
    title: z.string().max(300),
    start: z.number().min(0),
    end: z.number(),
  })
  .refine(({ start, end }) => end > start && end - start <= 4 * 3600);

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ message: "That lesson can’t be read." }, { status: 400 });
  if (!isConfigured()) return Response.json({ status: "unavailable", reason: "not-configured" } satisfies QuizResult);

  const { videoId, title, start, end } = body.data;
  try {
    const windows = toWindows(await getCaptions(videoId), start, end);
    if (!windows.length) return Response.json({ status: "unavailable", reason: "no-captions" } satisfies QuizResult);
    const questions = await writeQuiz(title, windows, end - start < 5 * 60 ? 2 : 3);
    if (!questions.length) throw new Error("no usable questions");
    return Response.json({ status: "ok", questions } satisfies QuizResult);
  } catch (error) {
    console.error("quiz failed", videoId, error);
    const message = error instanceof YouTubeError ? error.message : "The quiz could not be written.";
    return Response.json({ message }, { status: 502 });
  }
}
