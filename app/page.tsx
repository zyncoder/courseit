import { ExamplePlan } from "@/components/example-plan";
import { ExampleQuiz } from "@/components/example-quiz";
import { Header } from "@/components/header";
import { MyCourses } from "@/components/my-courses";
import { UrlForm } from "@/components/url-form";
import { EXAMPLE_LENGTH, EXAMPLE_LESSONS } from "@/lib/example";
import { duration, timestamp } from "@/lib/format";
import { planDays } from "@/lib/plan";

const RULES = [
  ["A passed quiz", "Finishes the lesson, unlocks the next one and keeps your streak."],
  ["A ticked box", "Moves you past what you already know. It doesn’t count toward the streak."],
  ["A missed day", "Moves nothing. The next lesson waits where you stopped."],
  ["A long chapter", "Stays whole. Its day is marked as an extended session."],
];

export default function Home() {
  const days = planDays(EXAMPLE_LESSONS, 60);
  return (
    <>
      <Header>
        <a href="#days">The days</a>
        <a href="#quizzes">The quizzes</a>
      </Header>
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-text">
              <h1>Finish the <span className="unbroken">ten-hour</span> tutorial.</h1>
              <p className="lead">CourseIt turns long YouTube videos and playlists into daily lessons.</p>
              <UrlForm />
            </div>
            <ExamplePlan />
          </div>
        </section>

        <MyCourses />

        <section className="container cut" id="days" aria-labelledby="cut-title">
          <h2 id="cut-title">One video, cut where the topics change</h2>
          <figure>
            <div className="ruler" aria-hidden="true"><span>{timestamp(0)}</span><span>{timestamp(EXAMPLE_LENGTH)}</span></div>
            <div className="whole"><span>On YouTube: {duration(EXAMPLE_LENGTH)}</span></div>
            <ol className="strip">
              {days.map((day, i) => (
                <li key={i} style={{ "--span": day.seconds } as React.CSSProperties}>
                  <strong>Day {i + 1}</strong>
                  <ol>
                    {day.lessons.map((lesson) => {
                      const { title, start, end } = EXAMPLE_LESSONS[lesson];
                      return <li key={title} style={{ "--span": end - start } as React.CSSProperties}><span>{title}</span></li>;
                    })}
                  </ol>
                </li>
              ))}
            </ol>
            <figcaption>The example course at 60 minutes a day.<span className="wide-only"> Widths are to scale.</span></figcaption>
          </figure>
        </section>

        <section className="band" id="quizzes" aria-labelledby="quiz-title">
          <div className="container band-grid">
            <div>
              <h2 id="quiz-title">Get it wrong, see it again</h2>
              <p className="lead">Each lesson ends in a short quiz. A miss takes you back to the minute it was explained.</p>
            </div>
            <ExampleQuiz />
          </div>
        </section>

        <section className="container rules" aria-labelledby="rules-title">
          <h2 id="rules-title">What moves you forward</h2>
          <dl>
            {RULES.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}
          </dl>
        </section>
      </main>
      <footer className="footer">
        <div className="container">
          <p className="wordmark">CourseIt</p>
          <p>There is no account. Your courses and streak are kept in this browser. Videos play from YouTube, and views count for their creators.</p>
          <a href="#url">Paste a link</a>
        </div>
      </footer>
    </>
  );
}
