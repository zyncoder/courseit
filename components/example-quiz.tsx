"use client";
import { useState } from "react";
import { timestamp } from "@/lib/format";
import { Quiz } from "./quiz";

const QUESTION = {
  question: "In Python, what does \"ha\" * 3 give you?",
  options: ["An error", "\"hahaha\"", "\"ha3\"", "[\"ha\", \"ha\", \"ha\"]"],
  answer: 1,
  explanation: "Multiplying a string by a whole number repeats it.",
  at: 2180,
};

export function ExampleQuiz() {
  const [jump, setJump] = useState<number>();
  return (
    <div className="sheet">
      <Quiz questions={[QUESTION]} onRewatch={setJump} />
      <p className="caption" role="status">
        {jump === undefined
          ? "A sample question. Try a wrong answer."
          : `In a lesson, the video would now play from ${timestamp(jump)}.`}
      </p>
    </div>
  );
}
