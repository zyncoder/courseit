export type Lesson = { title: string; videoId: string; start: number; end: number };

/** How the lesson boundaries were found. */
export type Cut = "chapters" | "topics" | "even" | "videos";

export type CourseDraft = {
  id: string;
  title: string;
  author: string;
  cut: Cut;
  lessons: Lesson[];
};

export type Question = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  /** Seconds into the video where the answer is explained. */
  at: number;
};

export type QuizResult =
  | { status: "ok"; questions: Question[] }
  | { status: "unavailable"; reason: "no-captions" | "not-configured" };

/** "manual" is a ticked box: it moves the course on but does not count toward the streak. */
export type Completion = { at: number; via: "quiz" | "watched" | "manual" };

export type Course = CourseDraft & {
  minutes: number;
  createdAt: number;
  done: Record<number, Completion>;
  watched: Record<number, number>;
  position: Record<number, number>;
  quizzes: Record<number, Question[]>;
};

export type BuildEvent =
  | { type: "stage"; text: string }
  | { type: "course"; course: CourseDraft }
  | { type: "error"; message: string };
