import Link from "next/link";

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="masthead">
      <div className="container masthead-row">
        <Link href="/" className="wordmark" aria-label="CourseIt home">CourseIt</Link>
        {children && <nav aria-label="Main">{children}</nav>}
      </div>
    </header>
  );
}
