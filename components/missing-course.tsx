import Link from "next/link";

export const MissingCourse = () => (
  <div className="narrow">
    <h1>This course isn’t here</h1>
    <p>Courses are kept in the browser that made them. Paste the link again to make it here.</p>
    <p><Link className="btn btn--primary" href="/#url">Paste a link</Link></p>
  </div>
);
