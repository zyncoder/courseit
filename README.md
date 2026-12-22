# CourseIt

Turns a long YouTube video or playlist into a daily course: short lessons, a plan that fits your minutes a day, a quiz after each lesson, and a streak.

Built with Next.js (App Router), React and TypeScript. No database: courses, progress and the streak live in the learner's browser (`localStorage`).

## Run it

Needs Node 22.18 or newer.

```bash
npm install
cp .env.example .env.local   # then add your keys
npm run dev
```

| Variable | What it does |
| --- | --- |
| `ANTHROPIC_API_KEY` | Writes quizzes, and finds topics in videos without chapters. Without it, lessons are completed by watching 80%. |
| `YOUTUBE_API_KEY` | Optional. Reads titles, chapters and playlists from the official Data API instead of YouTube's own page endpoints. |

`npm test` runs the unit tests, `npm run typecheck` the types, `npm run build` the production build.

## Deploy to Cloudflare Workers

In the Worker's build settings, set:

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler deploy`

Don't use `npm run build` as the build command: it builds for Node, and the deploy then fails with "Could not find compiled Open Next config". Add the two API keys as secrets under the Worker's own Variables and Secrets, not the build's.

From your own machine, `npm run deploy` does both steps, and `npm run preview` runs the Workers build locally.

## How it works

- **Ingestion** (`lib/youtube.ts`, `lib/build-course.ts`): creator chapters come from the description. Without them, Claude finds topic changes in the captions. Without captions or a key, the video is cut into even parts of about 15 minutes. Chapters under 2 minutes are joined to a neighbour.
- **Plan** (`lib/plan.ts`): consecutive lessons fill each day up to the budget. A lesson over the budget gets its own day, marked as extended.
- **Quizzes** (`lib/claude.ts`): the lesson's captions are split into numbered 30-second windows. Claude names the window that explains each answer, and the server turns it into a timestamp, so a rewatch link always points inside the lesson.
- **Player** (`components/player.tsx`): the YouTube IFrame API with YouTube's controls off and a scrubber that covers only the lesson. It pauses just before the lesson's end.
- **Streak**: a passed quiz counts, or 80% watched when there is no quiz. A ticked box moves the course on but does not count.

## Before going public

- **`/api/quiz` and `/api/course` have no sign-in or rate limit, and they spend Claude credits.** Add one.
- YouTube has no official API for reading other people's captions, so captions use an unofficial endpoint. YouTube can change it, and often blocks cloud servers. With `YOUTUBE_API_KEY` set, courses still work then, but without quizzes. Without it, single videos fail too, and only playlists load.
- Videos without captions are not transcribed (the PRD's Whisper fallback). That needs a background worker and the video's audio.
- YouTube still draws its own title bar, and may suggest videos while paused. Its terms don't allow covering the player.
- Claude Opus 5.6 needs an Anthropic organization with 30-day data retention.
