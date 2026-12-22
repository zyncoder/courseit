"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { duration, plural } from "@/lib/format";
import { currentDay, nextLesson, planDays } from "@/lib/plan";
import { removeCourse, useStore } from "@/lib/store";
import { LessonList } from "./lesson-list";
import { MissingCourse } from "./missing-course";
import { Progress } from "./progress";
import { Streak } from "./streak";

export function Dashboard({ id }: { id: string }) {
  const router = useRouter();
  const store = useStore();
  const course = store?.courses.find((c) => c.id === id);
  useEffect(() => {
    if (course) document.title = `${course.title} | CourseIt`;
  }, [course]);

  if (!store) return <p role="status">Opening your course…</p>;
  if (!course) return <MissingCourse />;

  const days = planDays(course.lessons, course.minutes);
  const today = currentDay(days, course.done);
  const day = days[today.index];
  const next = nextLesson(course.lessons.length, course.done);
  const started = next !== -1 && (course.position[next] ?? 0) > course.lessons[next].start + 5;

  return (
    <>
      <div className="course-head">
        <div>
          <h1>{course.title}</h1>
          {course.author && <p className="caption">By {course.author}</p>}
        </div>
        <Progress course={course} />
      </div>
      <div className="dash">
        <section className="sheet" aria-labelledby="today-title">
          <div className="sheet-head">
            <h2 id="today-title">{next === -1 ? "Course finished" : today.finished ? `Day ${today.index + 1} is done` : `Day ${today.index + 1}`}</h2>
            <p>{plural(day.lessons.length, "lesson")}, <span className="stamp">{duration(day.seconds)}</span></p>
          </div>
          {day.extended && <p className="note">Extended session: this lesson is longer than your {course.minutes} minutes.</p>}
          <LessonList course={course} lessons={day.lessons} />
          {next !== -1 && (
            <p className="actions">
              <Link className={today.finished ? "btn" : "btn btn--primary"} href={`/course/${id}/lesson/${next + 1}`}>
                {today.finished ? `Start day ${today.index + 2} early` : started ? `Resume lesson ${next + 1}` : `Start lesson ${next + 1}`}
              </Link>
            </p>
          )}
        </section>
        <Streak studied={store.studied} />
      </div>
      <section className="syllabus" aria-labelledby="syllabus-title">
        <h2 id="syllabus-title">All {plural(days.length, "day")}</h2>
        {days.map((d, i) => (
          <details key={i} open={days.length <= 2}>
            <summary>
              <span>Day {i + 1}</span>
              <span>{d.lessons.filter((l) => course.done[l]).length} of {plural(d.lessons.length, "lesson")} done</span>
              <span className="num">{duration(d.seconds)}</span>
              <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m3 6 5 5 5-5" /></svg>
            </summary>
            <LessonList course={course} lessons={d.lessons} />
          </details>
        ))}
      </section>
      <button
        type="button" className="btn"
        onClick={() => {
          if (!window.confirm(`Remove “${course.title}” and its progress? Your streak stays.`)) return;
          router.push("/");
          removeCourse(id);
        }}
      >
        Remove course
      </button>
    </>
  );
}
