import { duration } from "@/lib/format";
import type { Day } from "@/lib/plan";

/** The syllabus as a timetable: one row a day. */
export function PlanTable({ days, titles }: { days: Day[]; titles: string[] }) {
  return (
    <table className="plan">
      <thead>
        <tr><th scope="col">Day</th><th scope="col">Lessons</th><th scope="col" className="end">Time</th></tr>
      </thead>
      <tbody>
        {days.map((day, i) => (
          <tr key={i}>
            <th scope="row" className="num">{i + 1}</th>
            <td>
              {day.lessons.map((lesson) => titles[lesson]).join(", ")}
              {day.extended && <span className="note"> Extended session: one long lesson, kept whole.</span>}
            </td>
            <td className="num">{duration(day.seconds)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
