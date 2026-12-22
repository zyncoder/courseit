"use client";
import { useId, useState } from "react";

const PRESETS = [30, 45, 60, 90];
const clamp = (n: number) => Math.min(480, Math.max(5, Math.round(n) || 60));

export function MinutesField({ value, onChange, exact = false }: {
  value: number; onChange: (minutes: number) => void; exact?: boolean;
}) {
  const name = useId();
  const [text, setText] = useState(String(value));
  const choose = (minutes: number) => {
    setText(String(minutes));
    onChange(minutes);
  };
  return (
    <fieldset className="minutes">
      <legend>Minutes a day</legend>
      <div className="minutes-row">
        <div className="segments">
          {PRESETS.map((preset) => (
            <label key={preset}>
              <input type="radio" name={name} checked={value === preset} onChange={() => choose(preset)} />
              <span>{preset}</span>
            </label>
          ))}
        </div>
        {exact && (
          <label className="exact">
            or exactly
            <input
              type="number" min={5} max={480} value={text}
              onChange={(event) => {
                setText(event.target.value);
                const minutes = Number(event.target.value);
                if (minutes >= 5 && minutes <= 480) onChange(Math.round(minutes));
              }}
              onBlur={() => choose(clamp(Number(text)))}
            />
          </label>
        )}
      </div>
    </fieldset>
  );
}
