import "server-only";
import type { Cue } from "./chapters.ts";

/** An error whose message is written for the learner. */
export class YouTubeError extends Error {}

export type Video = { id: string; title: string; author: string; length: number; description: string };
export type Playlist = { title: string; author: string; videos: { id: string; title: string; length: number }[] };

const MAX_VIDEOS = 200;
const ANDROID = { clientName: "ANDROID", clientVersion: "20.10.38", androidSdkVersion: 30, hl: "en" };
const WEB = { clientName: "WEB", clientVersion: "2.20250620.01.00", hl: "en" };
const apiKey = () => process.env.YOUTUBE_API_KEY;

// YouTube’s responses are untyped, so `any` stops at this file.

async function getJson(url: string, init?: RequestInit): Promise<any> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(20_000) });
  } catch (cause) {
    throw new YouTubeError("YouTube could not be reached. Try again in a moment.", { cause });
  }
  if (!response.ok) {
    throw new YouTubeError(`YouTube refused the request (${response.status}). Try again in a few minutes.`);
  }
  return response.json().catch((cause) => {
    throw new YouTubeError("YouTube sent back something unreadable. Try again in a moment.", { cause });
  });
}

const innertube = (endpoint: string, client: object, body: object) =>
  getJson(`https://www.youtube.com/youtubei/v1/${endpoint}?prettyPrint=false`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ context: { client }, ...body }),
  });

const dataApi = (path: string, params: Record<string, string>) =>
  getJson(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key: apiKey()! })}`);

async function getPlayer(id: string): Promise<any> {
  const player = await innertube("player", ANDROID, { videoId: id, contentCheckOk: true, racyCheckOk: true });
  const { status, reason } = player.playabilityStatus ?? {};
  if (status === "LOGIN_REQUIRED" && /bot/i.test(reason ?? "")) {
    if (!apiKey()) console.error("YouTube is blocking this server. Set YOUTUBE_API_KEY to read videos officially.");
    throw new YouTubeError("YouTube isn’t letting this server read single videos. A playlist link may still work.");
  }
  if (status !== "OK") {
    throw new YouTubeError(`YouTube says this video can’t be played${reason ? `: ${reason}` : ""}.`);
  }
  return player;
}

export async function getVideo(id: string): Promise<Video> {
  let video: Video;
  let embeddable: boolean;
  if (apiKey()) {
    const { items } = await dataApi("videos", { part: "snippet,contentDetails,status", id });
    const item = items?.[0];
    if (!item) throw new YouTubeError("This video is private or no longer exists.");
    embeddable = item.status.embeddable;
    video = {
      id,
      title: item.snippet.title,
      author: item.snippet.channelTitle,
      description: item.snippet.description,
      length: isoSeconds(item.contentDetails.duration),
    };
  } else {
    const player = await getPlayer(id);
    const details = player.videoDetails;
    embeddable = player.playabilityStatus.playableInEmbed !== false;
    video = {
      id,
      title: details.title,
      author: details.author,
      description: details.shortDescription ?? "",
      length: Number(details.lengthSeconds),
    };
  }
  if (!embeddable) throw new YouTubeError("The creator doesn’t allow this video to play outside YouTube.");
  if (!video.length) throw new YouTubeError("This is a live stream. It can become a course once it has ended.");
  return video;
}

export async function getPlaylist(id: string): Promise<Playlist> {
  const playlist = await (apiKey() ? playlistFromDataApi(id) : playlistFromPage(id));
  playlist.videos = playlist.videos.filter((video) => video.length > 0).slice(0, MAX_VIDEOS);
  if (!playlist.videos.length) throw new YouTubeError("This playlist is private, empty or no longer exists.");
  return playlist;
}

async function playlistFromDataApi(id: string): Promise<Playlist> {
  const { items: lists } = await dataApi("playlists", { part: "snippet", id });
  if (!lists?.length) throw new YouTubeError("This playlist is private or no longer exists.");
  const videos: Playlist["videos"] = [];
  let pageToken = "";
  do {
    const page = await dataApi("playlistItems", {
      part: "contentDetails", playlistId: id, maxResults: "50", ...(pageToken && { pageToken }),
    });
    const ids = page.items.map((item: any) => item.contentDetails.videoId).join(",");
    if (ids) {
      const { items } = await dataApi("videos", { part: "snippet,contentDetails,status", id: ids, maxResults: "50" });
      for (const item of items) {
        if (!item.status.embeddable) continue;
        videos.push({ id: item.id, title: item.snippet.title, length: isoSeconds(item.contentDetails.duration) });
      }
    }
    pageToken = page.nextPageToken ?? "";
  } while (pageToken && videos.length < MAX_VIDEOS);
  return { title: lists[0].snippet.title, author: lists[0].snippet.channelTitle, videos };
}

async function playlistFromPage(id: string): Promise<Playlist> {
  let page = await innertube("browse", WEB, { browseId: `VL${id}` });
  const title = page.metadata?.playlistMetadataRenderer?.title ?? "Playlist";
  const owner = findAll(page, "videoOwnerRenderer")[0]?.title ?? findAll(page, "ownerText")[0];
  const author = owner?.runs?.[0]?.text ?? "";
  const videos = new Map<string, Playlist["videos"][number]>();
  for (;;) {
    const before = videos.size;
    for (const item of findAll(page, "playlistVideoRenderer")) {
      if (item.isPlayable === false) continue;
      videos.set(item.videoId, {
        id: item.videoId, title: item.title?.runs?.[0]?.text ?? "Untitled", length: Number(item.lengthSeconds ?? 0),
      });
    }
    for (const item of findAll(page, "lockupViewModel")) {
      if (item.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO") continue;
      const badge = findAll(item, "thumbnailBadgeViewModel").find((b) => /^[\d:]+$/.test(b.text ?? ""));
      videos.set(item.contentId, {
        id: item.contentId,
        title: item.metadata?.lockupMetadataViewModel?.title?.content ?? "Untitled",
        length: badge ? badge.text.split(":").reduce((sum: number, part: string) => sum * 60 + Number(part), 0) : 0,
      });
    }
    const token = findAll(page, "continuationCommand")[0]?.token;
    if (!token || videos.size === before || videos.size >= MAX_VIDEOS) break;
    page = await innertube("browse", WEB, { continuation: token });
  }
  return { title, author, videos: [...videos.values()] };
}

/** Every value stored under `key`, at any depth, in document order. */
function findAll(node: any, key: string, found: any[] = []): any[] {
  if (Array.isArray(node)) for (const child of node) findAll(child, key, found);
  else if (node && typeof node === "object") {
    for (const [name, child] of Object.entries(node)) {
      if (name === key) found.push(child);
      else findAll(child, key, found);
    }
  }
  return found;
}

function isoSeconds(iso: string): number {
  const [, d, h, m, s] = /P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/.exec(iso) ?? [];
  return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
}

// Every lesson of a long video needs the same captions, so keep the last few.
// Finished results only: on Cloudflare a request can't wait on another request's fetch.
const captions = new Map<string, Cue[]>();

/** Caption cues for a video, or an empty list when it has none. */
export async function getCaptions(id: string): Promise<Cue[]> {
  const cached = captions.get(id);
  if (cached) return cached;
  const cues = await fetchCaptions(id);
  captions.set(id, cues);
  if (captions.size > 5) captions.delete(captions.keys().next().value!);
  return cues;
}

async function fetchCaptions(id: string): Promise<Cue[]> {
  const player = await getPlayer(id);
  const tracks: any[] = player.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  // The automatic track is in the spoken language. A track written by a person in that language is better.
  const spoken = tracks.find((t) => t.kind === "asr")?.languageCode?.split("-")[0] ?? "en";
  const written = tracks.filter((t) => t.kind !== "asr");
  const track = written.find((t) => t.languageCode.startsWith(spoken)) ?? tracks.find((t) => t.kind === "asr") ?? written[0];
  if (!track) return [];
  const url = new URL(track.baseUrl, "https://www.youtube.com");
  url.searchParams.set("fmt", "json3");
  const { events = [] } = await getJson(url.href);
  return events
    .map((event: any) => ({
      at: event.tStartMs / 1000,
      text: (event.segs ?? []).map((seg: any) => seg.utf8).join("").replace(/\s+/g, " ").trim(),
    }))
    .filter((cue: Cue) => cue.text);
}
