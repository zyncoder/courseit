import { plural } from "@/lib/format";
import { planDays } from "@/lib/plan";
import type { Course } from "@/lib/types";

export function Progress({ course }: { course: Course }) {
  const total = course.lessons.length;
  const done = Object.keys(course.done).length;
  const daysLeft = planDays(course.lessons, course.minutes).filter((d) => d.lessons.some((i) => !course.done[i])).length;
  return (
    <div className="progress">
      <progress value={done} max={total} aria-label="Course progress" />
      <p>
        <span>{done} of {total} lessons done</span>
        <span>{done === total ? "Course finished" : `${plural(total - done, "lesson")} and ${plural(daysLeft, "day")} left`}</span>
      </p>
    </div>
  );
}
