import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";
import { Header } from "@/components/header";

export const metadata: Metadata = { title: "Course" };

export default async function Page({ params }: PageProps<"/course/[id]">) {
  const { id } = await params;
  return (
    <>
      <Header><a href="/#url">New course</a></Header>
      <main className="container app"><Dashboard id={id} /></main>
    </>
  );
}
