"use client";
import { useState } from "react";
import { EXAMPLE_LENGTH, EXAMPLE_LESSONS } from "@/lib/example";
import { duration, plural } from "@/lib/format";
import { planDays } from "@/lib/plan";
import { MinutesField } from "./minutes-field";
import { PlanTable } from "./plan-table";

export function ExamplePlan() {
  const [minutes, setMinutes] = useState(60);
  const days = planDays(EXAMPLE_LESSONS, minutes);
  return (
    <section className="sheet example" aria-labelledby="example-title">
      <div className="sheet-head">
        <h2 id="example-title">Example course</h2>
        <p className="num">{duration(EXAMPLE_LENGTH)}</p>
      </div>
      <MinutesField value={minutes} onChange={setMinutes} />
      <p className="outcome" aria-live="polite">
        {EXAMPLE_LESSONS.length} lessons in {plural(days.length, "day")}
      </p>
      <PlanTable days={days} titles={EXAMPLE_LESSONS.map((l) => l.title)} />
    </section>
  );
}
