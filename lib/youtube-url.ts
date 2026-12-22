export type Source = { kind: "video"; id: string } | { kind: "playlist"; id: string; videoId?: string };

export const VIDEO_ID = /^[\w-]{11}$/;
const HOSTS = new Set(["youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com", "youtu.be"]);

/** Reads any common YouTube link. A video opened from a playlist counts as the playlist. */
export function parseYouTubeUrl(input: string): Source | null {
  let url: URL;
  try {
    const text = input.trim();
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (!HOSTS.has(host)) return null;

  const [first = "", second = ""] = url.pathname.split("/").filter(Boolean);
  let videoId = url.searchParams.get("v") ?? "";
  if (host === "youtu.be") videoId = first;
  else if (["shorts", "live", "embed", "v"].includes(first)) videoId = second;
  const video = VIDEO_ID.test(videoId) ? videoId : undefined;

  // RD… lists are endless mixes, WL and LL are private: none of them is a course.
  const list = url.searchParams.get("list") ?? "";
  if (/^(PL|UU|FL|OL)[\w-]+$/.test(list)) return { kind: "playlist", id: list, videoId: video };
  return video ? { kind: "video", id: video } : null;
}
