"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { Progress } from "./progress";

export function MyCourses() {
  const courses = useStore()?.courses;
  if (!courses?.length) return null;
  return (
    <section className="container mine" aria-labelledby="mine-title">
      <h2 id="mine-title">Pick up where you left off</h2>
      <ul>
        {courses.map((course) => (
          <li key={course.id}>
            <h3><Link href={`/course/${course.id}`}>{course.title}</Link></h3>
            <Progress course={course} />
          </li>
        ))}
      </ul>
    </section>
  );
}
