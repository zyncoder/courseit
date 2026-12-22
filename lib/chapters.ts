export type Chapter = { title: string; start: number };
export type Segment = { title: string; start: number; end: number };
export type Cue = { at: number; text: string };

const STAMP = /(?<![\d:])(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?![\d:])/;
const MIN_LESSON = 120;

/** Creator chapters are timestamped lines in the video description. */
export function parseChapters(description: string, length: number): Chapter[] {
  const chapters: Chapter[] = [];
  for (const line of description.split("\n")) {
    const match = STAMP.exec(line);
    if (!match) continue;
    const start = Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
    const title = line
      .replace(match[0], "")
      .replace(/[([]\s*[)\]]/g, "")
      .replace(/^[\s\-–—:|•*.▶►]+|[\s\-–—:|•*]+$/g, "")
      .trim();
    if (!title || start >= length) continue;
    if (chapters.length && start <= chapters[chapters.length - 1].start) continue;
    chapters.push({ title, start });
  }
  if (chapters.length < 3) return [];
  if (chapters[0].start > 0) chapters.unshift({ title: "Introduction", start: 0 });
  return chapters;
}

/** Closes each chapter at the next one's start, and joins chapters too short to be a lesson. */
export function toSegments(chapters: Chapter[], length: number): Segment[] {
  const groups: { titles: string[]; start: number; end: number }[] = [];
  chapters.forEach((chapter, i) => {
    const end = chapters[i + 1]?.start ?? length;
    const open = groups[groups.length - 1];
    if (open && open.end - open.start < MIN_LESSON) {
      open.titles.push(chapter.title);
      open.end = end;
    } else {
      groups.push({ titles: [chapter.title], start: chapter.start, end });
    }
  });
  const last = groups[groups.length - 1];
  const before = groups[groups.length - 2];
  if (before && last.end - last.start < MIN_LESSON) {
    before.titles.push(...last.titles);
    before.end = last.end;
    groups.pop();
  }
  return groups.map(({ titles, start, end }) => ({ title: joinTitles(titles), start, end }));
}

function joinTitles(titles: string[]): string {
  if (titles.length === 1) return titles[0];
  return titles.length === 2 ? `${titles[0]}, ${titles[1]}` : `${titles[0]} to ${titles[titles.length - 1]}`;
}

/** Last resort: parts of about 15 minutes, moved to the longest pause nearby when captions exist. */
export function evenChapters(length: number, cues: Cue[] = [], target = 900): Chapter[] {
  const parts = Math.max(1, Math.round(length / target));
  return Array.from({ length: parts }, (_, i) => {
    const ideal = (i * length) / parts;
    return { title: `Part ${i + 1}`, start: i === 0 ? 0 : nearestPause(cues, ideal) };
  });
}

function nearestPause(cues: Cue[], around: number): number {
  let best = around;
  let longest = 0;
  for (let i = 1; i < cues.length; i++) {
    if (Math.abs(cues[i].at - around) > 90) continue;
    const gap = cues[i].at - cues[i - 1].at;
    if (gap > longest) [longest, best] = [gap, cues[i].at];
  }
  return Math.floor(best);
}

/** Groups caption cues into windows of about `size` seconds, each stamped with its first cue. */
export function toWindows(cues: Cue[], start = 0, end = Infinity, size = 30): Cue[] {
  const windows: Cue[] = [];
  for (const cue of cues) {
    if (cue.at < start || cue.at >= end) continue;
    const open = windows[windows.length - 1];
    if (open && cue.at - open.at < size) open.text += ` ${cue.text}`;
    else windows.push({ ...cue });
  }
  return windows;
}
