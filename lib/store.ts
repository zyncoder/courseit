"use client";
import { useSyncExternalStore } from "react";
import { dateKey } from "./plan";
import type { Completion, Course, CourseDraft } from "./types";

/** Everything the learner has, kept in this browser. */
export type State = { courses: Course[]; studied: string[]; captions: boolean };

const KEY = "courseit:v1";
const EMPTY: State = { courses: [], studied: [], captions: false };
const listeners = new Set<() => void>();
let raw: string | null | undefined;
let state = EMPTY;

function read(): State {
  let next: string | null = null;
  try {
    next = localStorage.getItem(KEY);
  } catch {
    return state; // Storage is blocked: carry on in memory.
  }
  if (next !== raw) {
    raw = next;
    try {
      state = next ? { ...EMPTY, ...JSON.parse(next) } : EMPTY;
    } catch {
      state = EMPTY;
    }
  }
  return state;
}

function write(next: State) {
  state = next;
  const text = JSON.stringify(next);
  try {
    localStorage.setItem(KEY, text);
    raw = text;
  } catch (error) {
    console.error("progress could not be saved", error);
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Null until the browser's copy has been read. */
export const useStore = () => useSyncExternalStore<State | null>(subscribe, read, () => null);

export function updateCourse(id: string, change: (course: Course) => Partial<Course>) {
  const current = read();
  write({ ...current, courses: current.courses.map((c) => (c.id === id ? { ...c, ...change(c) } : c)) });
}

export function addCourse(draft: CourseDraft, minutes: number) {
  const current = read();
  const course: Course = { ...draft, minutes, createdAt: Date.now(), done: {}, watched: {}, position: {}, quizzes: {} };
  write({ ...current, courses: [course, ...current.courses.filter((c) => c.id !== draft.id)] });
}

export function removeCourse(id: string) {
  const current = read();
  write({ ...current, courses: current.courses.filter((c) => c.id !== id) });
}

export function setCaptions(captions: boolean) {
  write({ ...read(), captions });
}

export function completeLesson(id: string, index: number, via: Completion["via"]) {
  updateCourse(id, ({ done }) => {
    // Passing a quiz replaces a ticked box, but nothing downgrades a pass.
    if (done[index] && (done[index].via !== "manual" || via === "manual")) return {};
    return { done: { ...done, [index]: { at: Date.now(), via } } };
  });
  if (via === "manual") return;
  const current = read();
  const today = dateKey(new Date());
  if (!current.studied.includes(today)) write({ ...current, studied: [...current.studied, today] });
}

export function reopenLesson(id: string, index: number) {
  updateCourse(id, ({ done }) => {
    const next = { ...done };
    delete next[index];
    return { done: next };
  });
}
