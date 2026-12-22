/** The sample course on the home page. Illustrative: not a real video. */
const MINUTES: [string, number][] = [
  ["What Python is", 12], ["Variables", 14], ["Strings", 16], ["Numbers", 18],
  ["Lists", 15], ["Tuples", 11], ["Dictionaries", 19], ["Sets", 12],
  ["Conditions", 17], ["Loops", 21], ["Functions", 22],
  ["Scope", 12], ["Modules", 13], ["Files", 16], ["Errors", 18],
  ["Testing", 4], ["Packaging", 3], ["Where to go next", 2],
];

let clock = 0;
export const EXAMPLE_LESSONS = MINUTES.map(([title, minutes]) => {
  const start = clock;
  clock += minutes * 60;
  return { title, start, end: clock };
});
export const EXAMPLE_LENGTH = clock;
