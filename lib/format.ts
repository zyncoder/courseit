/** 2180 -> "0:36:20" */
export function timestamp(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/** 200 -> "3:20", for clocks inside a lesson. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return s >= 3600 ? timestamp(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 840 -> "14 min", 14700 -> "4 h 5 min" */
export function duration(seconds: number): string {
  const min = Math.max(1, Math.round(seconds / 60));
  if (min < 60) return `${min}\u00a0min`;
  const rest = min % 60;
  return `${Math.floor(min / 60)}\u00a0h${rest ? ` ${rest}\u00a0min` : ""}`;
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
