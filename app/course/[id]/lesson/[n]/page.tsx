import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { LessonView } from "@/components/lesson-view";

export const metadata: Metadata = { title: "Lesson" };

export default async function Page({ params }: PageProps<"/course/[id]/lesson/[n]">) {
  const { id, n } = await params;
  return (
    <>
      <Header><Link href={`/course/${id}`}>Back to the course</Link></Header>
      <main className="container app"><LessonView key={`${id}/${n}`} id={id} index={Number(n) - 1} /></main>
    </>
  );
}
