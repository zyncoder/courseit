import type { Metadata } from "next";
import { Header } from "@/components/header";
import { NewCourse } from "@/components/new-course";

export const metadata: Metadata = { title: "New course" };

export default async function Page({ searchParams }: PageProps<"/new">) {
  const { url } = await searchParams;
  const link = typeof url === "string" ? url : "";
  return (
    <>
      <Header />
      <main className="container app"><NewCourse key={link} url={link} /></main>
    </>
  );
}
