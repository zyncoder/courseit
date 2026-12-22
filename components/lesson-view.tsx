"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { currentDay, isUnlocked, nextLesson, planDays, streakLength } from "@/lib/plan";
import { plural } from "@/lib/format";
import { completeLesson, setCaptions, updateCourse, useStore, type State } from "@/lib/store";
import type { Course, QuizResult } from "@/lib/types";
import { LessonList } from "./lesson-list";
import { MissingCourse } from "./missing-course";
import { Player, type PlayerHandle } from "./player";
import { Quiz } from "./quiz";

/** Share of a lesson to watch before it counts, when there is no quiz to pass. */
const ENOUGH = 0.8;

export function LessonView({ id, index }: { id: string; index: number }) {
  const store = useStore();
  const course = store?.courses.find((c) => c.id === id);
  if (!store) return <p role="status">Opening the lesson…</p>;
  if (!course?.lessons[index]) return <MissingCourse />;
  if (!isUnlocked(index, course.lessons.length, course.done)) {
    const next = nextLesson(course.lessons.length, course.done);
    return (
      <div className="narrow">
        <h1>Lesson {index + 1} is locked</h1>
        <p>Finish “{course.lessons[next].title}” first. If you already know it, tick it off on the course page.</p>
        <p><Link className="btn btn--primary" href={`/course/${id}/lesson/${next + 1}`}>Go to lesson {next + 1}</Link></p>
      </div>
    );
  }
  return <Lesson store={store} course={course} index={index} />;
}

type QuizState = { status: "idle" | "loading" | "failed" } | QuizResult;

function Lesson({ store, course, index }: { store: State; course: Course; index: number }) {
  const { id } = course;
  const lesson = course.lessons[index];
  const length = lesson.end - lesson.start;
  const saved = course.quizzes[index];
  const [phase, setPhase] = useState<"watch" | "quiz" | "done">("watch");
  const [quiz, setQuiz] = useState<QuizState>(saved ? { status: "ok", questions: saved } : { status: "idle" });
  const [rewatching, setRewatching] = useState(false);
  const player = useRef<PlayerHandle>(null);
  const panel = useRef<HTMLDivElement>(null);
  const unsaved = useRef({ watched: 0, at: 0 });

  const position = course.position[index] ?? lesson.start;
  const from = position > lesson.start && position < lesson.end - 10 ? position : lesson.start;
  const watched = (course.watched[index] ?? 0) / length;

  useEffect(() => {
    document.title = `${lesson.title} | CourseIt`;
  }, [lesson.title]);

  const flush = () => {
    const { watched, at } = unsaved.current;
    if (!at) return;
    unsaved.current = { watched: 0, at: 0 };
    updateCourse(id, (c) => ({
      watched: { ...c.watched, [index]: (c.watched[index] ?? 0) + watched },
      position: { ...c.position, [index]: at },
    }));
  };
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });
  useEffect(() => {
    const save = () => flushRef.current();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, []);

  const loadQuiz = async () => {
    setQuiz({ status: "loading" });
    try {
      const response = await fetch("/api/quiz", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...lesson, title: lesson.title.slice(0, 300) }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const result: QuizResult = await response.json();
      if (result.status === "ok") {
        updateCourse(id, (c) => ({ quizzes: { ...c.quizzes, [index]: result.questions } }));
      }
      setQuiz(result);
    } catch {
      setQuiz({ status: "failed" });
    }
  };

  const toQuiz = () => {
    flush();
    player.current?.pause();
    if (document.fullscreenElement) void document.exitFullscreen();
    if (quiz.status === "idle") void loadQuiz();
    setPhase("quiz");
    setRewatching(false);
  };

  useEffect(() => {
    if (phase !== "watch") panel.current?.focus();
  }, [phase]);

  const watchFrom = (at: number) => {
    setPhase("watch");
    player.current?.playFrom(at);
  };

  const finish = (via: "quiz" | "watched") => {
    completeLesson(id, index, via);
    setPhase("done");
  };

  const days = planDays(course.lessons, course.minutes);
  const day = days.findIndex((d) => d.lessons.includes(index));

  return (
    <div className="lesson">
      <div className="lesson-main">
        <div hidden={phase !== "watch"}>
          <Player
            ref={player} lesson={lesson} from={from} captions={store.captions} onCaptions={(on) => { flush(); setCaptions(on); }}
            // Written while the learner watches, so there is no wait at the end.
            onPlay={() => quiz.status === "idle" && void loadQuiz()}
            onProgress={(at, seconds) => {
              unsaved.current.at = at;
              unsaved.current.watched += seconds;
              if (unsaved.current.watched >= 5) flush();
            }}
            onEnd={toQuiz}
          />
        </div>
        <div ref={panel} tabIndex={-1} className="sheet panel" hidden={phase === "watch"}>
          {quiz.status === "ok" && (
            <div hidden={phase !== "quiz"}>
              <Quiz questions={quiz.questions} onPass={() => finish("quiz")} onRewatch={(at) => { setRewatching(true); watchFrom(at); }} />
            </div>
          )}
          {phase === "quiz" && quiz.status !== "ok" && (
            <NoQuiz quiz={quiz} watched={watched} onRetry={loadQuiz} onFinish={() => finish("watched")} onWatch={() => watchFrom(lesson.start)} />
          )}
          {phase === "done" && <LessonDone store={store} course={course} index={index} day={day} />}
        </div>
        <div className="lesson-title">
          <div>
            <h1>{lesson.title}</h1>
            <p className="caption">Lesson {index + 1} of {course.lessons.length}, {course.title}</p>
          </div>
          {phase === "watch" && (
            <button type="button" className={rewatching ? "btn btn--primary" : "btn"} onClick={toQuiz}>
              {rewatching ? "Back to the question" : quiz.status === "unavailable" ? "Finish lesson" : "Go to the quiz"}
            </button>
          )}
          {phase === "quiz" && <button type="button" className="btn" onClick={() => setPhase("watch")}>Back to the video</button>}
        </div>
      </div>
      <aside aria-labelledby="day-title">
        <h2 id="day-title">Day {day + 1} of {days.length}</h2>
        <LessonList course={course} lessons={days[day].lessons} current={index} />
      </aside>
    </div>
  );
}

function NoQuiz({ quiz, watched, onRetry, onFinish, onWatch }: {
  quiz: Exclude<QuizState, { status: "ok" }>; watched: number; onRetry: () => void; onFinish: () => void; onWatch: () => void;
}) {
  if (quiz.status === "idle" || quiz.status === "loading") {
    return (
      <>
        <h2>Writing your quiz</h2>
        <progress className="busy keep-motion" aria-label="Writing your quiz" />
      </>
    );
  }
  const enough = watched >= ENOUGH;
  const percent = Math.min(100, Math.round(watched * 100));
  return (
    <>
      <h2>{quiz.status === "failed" ? "The quiz didn’t arrive" : "No quiz for this lesson"}</h2>
      <p>
        {quiz.status === "unavailable" && (quiz.reason === "no-captions"
          ? "This part of the video has no captions to write one from. "
          : "Quizzes aren’t set up on this server. ")}
        {enough ? "You’ve watched enough for it to count." : `Watch ${ENOUGH * 100}% and it counts anyway. You’re at ${percent}%.`}
      </p>
      <p className="actions">
        {quiz.status === "failed" && <button type="button" className={enough ? "btn" : "btn btn--primary"} onClick={onRetry}>Try the quiz again</button>}
        {enough
          ? <button type="button" className="btn btn--primary" onClick={onFinish}>Finish lesson</button>
          : <button type="button" className="btn" onClick={onWatch}>Watch from the start</button>}
      </p>
    </>
  );
}

function LessonDone({ store, course, index, day }: { store: State; course: Course; index: number; day: number }) {
  const days = planDays(course.lessons, course.minutes);
  const next = nextLesson(course.lessons.length, course.done);
  const dayDone = days[day].lessons.every((i) => course.done[i]);
  const rest = currentDay(days, course.done).finished;
  const streak = streakLength(store.studied);
  return (
    <>
      <h2>{next === -1 ? "You finished the course" : dayDone ? `Day ${day + 1} is done` : "Lesson done"}</h2>
      <p>{course.lessons[index].title} is ticked off. You’re on a streak of {plural(streak, "day")}.</p>
      <p className="actions">
        {next !== -1 && !rest && (
          <Link className="btn btn--primary" href={`/course/${course.id}/lesson/${next + 1}`}>Next: {course.lessons[next].title}</Link>
        )}
        <Link className={rest ? "btn btn--primary" : "btn"} href={`/course/${course.id}`}>Back to the course</Link>
      </p>
    </>
  );
}
