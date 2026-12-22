import "server-only";
import { evenChapters, parseChapters, toSegments, toWindows, type Cue } from "./chapters.ts";
import { findTopics, isConfigured } from "./claude.ts";
import type { CourseDraft, Cut, Lesson } from "./types.ts";
import type { Source } from "./youtube-url.ts";
import { getCaptions, getPlaylist, getVideo, type Video } from "./youtube.ts";

/** A playlist video longer than this is cut up instead of being one lesson. */
const LONG_VIDEO = 40 * 60;

type Report = (stage: string) => void;

export async function buildCourse(source: Source, report: Report): Promise<CourseDraft> {
  if (source.kind === "video") {
    report("Reading the video");
    const video = await getVideo(source.id);
    const { lessons, cut } = await cutVideo(video, report);
    return { id: video.id, title: video.title, author: video.author, cut, lessons };
  }

  report("Reading the playlist");
  const playlist = await getPlaylist(source.id);
  const lessons: Lesson[] = [];
  for (const [i, item] of playlist.videos.entries()) {
    if (item.length <= LONG_VIDEO) {
      lessons.push({ title: item.title, videoId: item.id, start: 0, end: item.length });
      continue;
    }
    report(`Cutting up video ${i + 1} of ${playlist.videos.length}`);
    lessons.push(...(await cutVideo(await getVideo(item.id), () => {})).lessons);
  }
  return { id: source.id, title: playlist.title, author: playlist.author, cut: "videos", lessons };
}

async function cutVideo(video: Video, report: Report): Promise<{ lessons: Lesson[]; cut: Cut }> {
  const build = (chapters: Parameters<typeof toSegments>[0], cut: Cut) => ({
    cut,
    lessons: toSegments(chapters, video.length).map((segment) => ({ ...segment, videoId: video.id })),
  });

  const chapters = parseChapters(video.description, video.length);
  if (chapters.length) return build(chapters, "chapters");

  report("No chapters here, so reading the captions");
  const cues: Cue[] = await getCaptions(video.id).catch((error) => {
    console.error("captions failed", video.id, error);
    return [];
  });
  if (cues.length && isConfigured()) {
    report("Finding where each topic starts");
    try {
      return build(await findTopics(video.title, toWindows(cues, 0, video.length, 60)), "topics");
    } catch (error) {
      console.error("topic detection failed", video.id, error);
    }
  }
  return build(evenChapters(video.length, cues), "even");
}
