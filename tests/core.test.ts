import assert from "node:assert/strict";
import { test } from "node:test";
import { evenChapters, parseChapters, toSegments, toWindows } from "../lib/chapters.ts";
import { EXAMPLE_LESSONS } from "../lib/example.ts";
import { duration, timestamp } from "../lib/format.ts";
import { currentDay, isUnlocked, planDays, streakLength, week } from "../lib/plan.ts";
import { parseYouTubeUrl } from "../lib/youtube-url.ts";

const lengths = (...minutes: number[]) => minutes.map((m) => ({ start: 0, end: m * 60 }));

test("reads the common YouTube links", () => {
  const video = { kind: "video", id: "dQw4w9WgXcQ" };
  for (const url of [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s",
    "youtu.be/dQw4w9WgXcQ?si=x",
    " https://m.youtube.com/shorts/dQw4w9WgXcQ ",
    "https://www.youtube.com/live/dQw4w9WgXcQ",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RDdQw4w9WgXcQ",
  ]) assert.deepEqual(parseYouTubeUrl(url), video, url);
  assert.equal(parseYouTubeUrl("https://www.youtube.com/playlist?list=PLabc123")?.kind, "playlist");
  assert.equal(parseYouTubeUrl("https://youtube.com/watch?v=dQw4w9WgXcQ&list=PLabc123")?.id, "PLabc123");
  for (const url of ["", "hello", "https://vimeo.com/1", "https://youtube.com.evil.io/watch?v=dQw4w9WgXcQ", "https://youtube.com/@name"])
    assert.equal(parseYouTubeUrl(url), null, url);
});

test("parses chapters from a description", () => {
  const text = "My course\n⌨️ (0:00:00) Introduction\n(0:03:10) Variables\n0:17:10 - Strings\n[1:02:03] Lists\nFollow me at 9:00\n9:59:59 Too late";
  assert.deepEqual(parseChapters(text, 7200).map((c) => c.start), [0, 190, 1030, 3723]);
  assert.equal(parseChapters(text, 7200)[2].title, "Strings");
  assert.deepEqual(parseChapters("Best bit at 3:20", 600), []);
});

test("joins chapters that are too short, and covers the whole video", () => {
  const segments = toSegments(
    [{ title: "Hi", start: 0 }, { title: "Setup", start: 30 }, { title: "Loops", start: 400 }, { title: "Bye", start: 980 }],
    1000,
  );
  assert.deepEqual(segments, [
    { title: "Hi, Setup", start: 0, end: 400 },
    { title: "Loops, Bye", start: 400, end: 1000 },
  ]);
});

test("cuts evenly at a pause when nothing else is known", () => {
  assert.deepEqual(evenChapters(1800).map((c) => c.start), [0, 900]);
  const cues = [{ at: 880, text: "a" }, { at: 884, text: "b" }, { at: 896, text: "c" }, { at: 899, text: "d" }];
  assert.equal(evenChapters(1800, cues)[1].start, 896);
  assert.equal(evenChapters(60).length, 1);
});

test("windows keep to the lesson and carry their own time", () => {
  const cues = [0, 10, 29, 31, 65, 90].map((at) => ({ at, text: String(at) }));
  assert.deepEqual(toWindows(cues, 10, 90), [{ at: 10, text: "10 29 31" }, { at: 65, text: "65" }]);
});

test("plans the example as in the PRD: 18 lessons, 5 days, 9 minutes on the last", () => {
  const days = planDays(EXAMPLE_LESSONS, 60);
  assert.equal(days.length, 5);
  assert.equal(days[0].lessons.length, 4);
  assert.equal(days[0].seconds, 3600);
  assert.equal(days[4].seconds, 9 * 60);
  assert.deepEqual(days.flatMap((d) => d.lessons), EXAMPLE_LESSONS.map((_, i) => i));
});

test("gives a lesson over the budget its own extended day", () => {
  const days = planDays(lengths(20, 90, 20), 60);
  assert.deepEqual(days.map((d) => d.extended), [false, true, false]);
});

test("a day finished today stays up until the next is started", () => {
  const days = planDays(lengths(30, 30, 30, 30), 60);
  const now = new Date(2026, 0, 10, 20);
  const on = (day: number) => ({ at: new Date(2026, 0, day, 9).getTime(), via: "quiz" as const });
  assert.deepEqual(currentDay(days, {}, now), { index: 0, finished: false });
  assert.deepEqual(currentDay(days, { 0: on(10), 1: on(10) }, now), { index: 0, finished: true });
  assert.deepEqual(currentDay(days, { 0: on(9), 1: on(9) }, now), { index: 1, finished: false });
  assert.deepEqual(currentDay(days, { 0: on(9), 1: on(10), 2: on(10) }, now), { index: 1, finished: false });
  assert.deepEqual(currentDay(days, { 0: on(9), 1: on(9), 2: on(9), 3: on(9) }, now), { index: 1, finished: true });
  assert.equal(isUnlocked(1, 4, {}), false);
  assert.equal(isUnlocked(1, 4, { 0: on(9) }), true);
});

test("counts streaks across months and forgives an unfinished today", () => {
  const now = new Date(2026, 2, 2, 12); // a Monday
  assert.equal(streakLength(["2026-02-27", "2026-02-28", "2026-03-01"], now), 3);
  assert.equal(streakLength(["2026-02-28", "2026-03-01", "2026-03-02"], now), 3);
  assert.equal(streakLength(["2026-02-28"], now), 0);
  assert.deepEqual(week(["2026-03-02"], now).map((d) => d.studied), [true, false, false, false, false, false, false]);
});

test("formats times", () => {
  assert.equal(timestamp(2180), "0:36:20");
  assert.equal(duration(14700), "4\u00a0h 5\u00a0min");
});
