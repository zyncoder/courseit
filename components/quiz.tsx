"use client";
import { useEffect, useRef, useState } from "react";
import { timestamp } from "@/lib/format";
import type { Question } from "@/lib/types";

export function Quiz({ questions, onRewatch, onPass, passLabel = "Finish lesson" }: {
  questions: Question[]; onRewatch: (at: number) => void; onPass?: () => void; passLabel?: string;
}) {
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState(false);
  const heading = useRef<HTMLLegendElement>(null);
  const question = questions[index];
  const last = index === questions.length - 1;

  useEffect(() => {
    if (index > 0) heading.current?.focus();
  }, [index]);

  const next = () => {
    if (last) return onPass?.();
    setIndex(index + 1);
    setWrong([]);
    setRight(false);
  };

  return (
    <div className="quiz">
      {questions.length > 1 && <p className="caption">Question {index + 1} of {questions.length}</p>}
      <fieldset>
        <legend ref={heading} tabIndex={-1}>{question.question}</legend>
        <ul className="options">
          {question.options.map((option, i) => {
            const state = right && i === question.answer ? "right" : wrong.includes(i) ? "wrong" : undefined;
            return (
              <li key={i}>
                <button
                  type="button" data-state={state} disabled={right || wrong.includes(i)}
                  onClick={() => (i === question.answer ? setRight(true) : setWrong([...wrong, i]))}
                >
                  <span>{option}</span>
                  {state && <span className="verdict">{state === "right" ? "Correct" : "Not this one"}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <div className="feedback" aria-live="polite">
        {right ? (
          <>
            <p><strong>Got it.</strong> {question.explanation}</p>
            {(!last || onPass) && (
              <button type="button" className="btn btn--primary" onClick={next}>{last ? passLabel : "Next question"}</button>
            )}
          </>
        ) : wrong.length > 0 ? (
          <>
            <p><strong>Not quite.</strong> Watch that part again, then pick another answer.</p>
            <button type="button" className="btn btn--primary" onClick={() => onRewatch(question.at)}>
              Rewatch from <span className="stamp">{timestamp(question.at)}</span>
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
