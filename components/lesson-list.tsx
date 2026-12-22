"use client";
import Link from "next/link";
import { duration } from "@/lib/format";
import { isUnlocked, nextLesson } from "@/lib/plan";
import { completeLesson, reopenLesson } from "@/lib/store";
import type { Course } from "@/lib/types";

/** A day's checklist. Ticking a box is allowed for any lesson; opening one needs the one before it. */
export function LessonList({ course, lessons, current }: { course: Course; lessons: number[]; current?: number }) {
  const next = nextLesson(course.lessons.length, course.done);
  return (
    <ul className="lessons">
      {lessons.map((i) => {
        const lesson = course.lessons[i];
        const done = !!course.done[i];
        const open = isUnlocked(i, course.lessons.length, course.done);
        return (
          <li key={i} data-done={done || undefined} data-next={i === next || undefined} aria-current={i === current ? "true" : undefined}>
            <label className="check">
              <input
                type="checkbox" checked={done}
                onChange={() => (done ? reopenLesson(course.id, i) : completeLesson(course.id, i, "manual"))}
              />
              <span className="visually-hidden">{lesson.title} is done</span>
            </label>
            {open ? (
              <Link href={`/course/${course.id}/lesson/${i + 1}`}>{lesson.title}</Link>
            ) : (
              <span className="locked">{lesson.title}<span className="visually-hidden"> (locked)</span></span>
            )}
            <span className="num">{duration(lesson.end - lesson.start)}</span>
          </li>
        );
      })}
    </ul>
  );
}
