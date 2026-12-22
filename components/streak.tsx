import { plural } from "@/lib/format";
import { streakLength, week } from "@/lib/plan";

export function Streak({ studied }: { studied: string[] }) {
  const count = streakLength(studied);
  return (
    <section className="streak" aria-labelledby="streak-title">
      <h2 id="streak-title">{count ? `${plural(count, "day")} in a row` : "No streak yet"}</h2>
      <ol>
        {week(studied).map((day) => (
          <li key={day.label} data-studied={day.studied || undefined} aria-current={day.today ? "date" : undefined}>
            <span>{day.label}</span>
            <span className="mark" aria-hidden="true">{day.studied && <Tick />}</span>
            <span className="visually-hidden">{day.studied ? "studied" : "not studied"}</span>
          </li>
        ))}
      </ol>
      <p className="caption">Pass one quiz a day to keep it going.</p>
    </section>
  );
}

const Tick = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 8.5 6.5 12 13 4.5" /></svg>
);
