import type { Completion, Lesson } from "./types.ts";

export type Day = { lessons: number[]; seconds: number; extended: boolean };

/**
 * Puts consecutive lessons into days without splitting or reordering them.
 * A lesson longer than the budget gets a day of its own, marked as extended.
 */
export function planDays(lessons: Pick<Lesson, "start" | "end">[], minutes: number): Day[] {
  const budget = minutes * 60;
  const days: Day[] = [];
  lessons.forEach((lesson, i) => {
    const seconds = lesson.end - lesson.start;
    const open = days[days.length - 1];
    if (open && open.seconds + seconds <= budget) {
      open.lessons.push(i);
      open.seconds += seconds;
    } else {
      days.push({ lessons: [i], seconds, extended: seconds > budget });
    }
  });
  return days;
}

export type Done = Record<number, Completion>;

/** The first lesson not yet done, or -1 when the course is finished. */
export const nextLesson = (count: number, done: Done) => {
  for (let i = 0; i < count; i++) if (!done[i]) return i;
  return -1;
};

export const isUnlocked = (index: number, count: number, done: Done) => {
  const next = nextLesson(count, done);
  return !!done[index] || next === -1 || index <= next;
};

/**
 * The day to show: the first unfinished one, except that a day finished today
 * stays on screen (finished: true) until the next one is started or tomorrow comes.
 */
export function currentDay(days: Day[], done: Done, now = new Date()): { index: number; finished: boolean } {
  const index = days.findIndex((day) => day.lessons.some((i) => !done[i]));
  if (index === -1) return { index: days.length - 1, finished: true };
  const started = days[index].lessons.some((i) => done[i]);
  const today = dateKey(now);
  const previous = days[index - 1];
  if (previous && !started && previous.lessons.some((i) => dateKey(new Date(done[i].at)) === today)) {
    return { index: index - 1, finished: true };
  }
  return { index, finished: false };
}

/** Local calendar date, so a streak follows the learner's own midnight. */
export function dateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const shift = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Consecutive study days up to today. A day not studied yet does not break the run. */
export function streakLength(studied: string[], now = new Date()): number {
  const set = new Set(studied);
  let day = set.has(dateKey(now)) ? now : shift(now, -1);
  let count = 0;
  while (set.has(dateKey(day))) {
    count++;
    day = shift(day, -1);
  }
  return count;
}

/** Monday to Sunday of the current week. */
export function week(studied: string[], now = new Date()) {
  const monday = shift(now, -((now.getDay() + 6) % 7));
  const today = dateKey(now);
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => {
    const key = dateKey(shift(monday, i));
    return { label, studied: studied.includes(key), today: key === today };
  });
}
