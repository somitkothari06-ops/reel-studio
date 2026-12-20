# Reel Studio

An original, early-stage project for creating and publishing Instagram Reels with customer-connected AI providers. The first provider targets are customer-owned Claude and Codex/ChatGPT plans, subject to each provider's integration and commercial terms.

## Status

Reel Studio is an early-access creation app at [somitkothari06-ops.github.io/reel-studio](https://somitkothari06-ops.github.io/reel-studio/). It supports email/password accounts, private cloud-saved projects, editable scenes that can be added, duplicated, removed, and reordered, scene images or MP4 clips, three color palettes, three video layouts, live preview, and JSON export. A local companion uses the customer's installed Codex or Claude Code CLI for storyboard generation and renders a 1080 × 1920 H.264 MP4. The hosted site sends jobs through the customer's private Supabase workspace, so it works over HTTPS without connecting the browser directly to localhost. The Codex path passed a live integration test; the Claude path is implemented but cannot be tested against a paid Claude plan without a login. This is **not yet the complete commercial product**: narration, timed captions, music controls, Instagram publishing, analytics, billing, and a signed companion installer are still to build.

- [Product and build plan](PLAN.md)
- [Public product research](PRODUCT_RESEARCH.md)
- [Technical due diligence and launch gates](TECHNICAL_DUE_DILIGENCE.md)

## Use the app

Create an account on the website. To use AI generation, install Node.js and the official Codex or Claude Code CLI, then sign in to that provider on your own computer. From `apps/web`, run:

```bash
npm ci
cp .env.example .env.local
npm run companion
```

Sign in to the same Reel Studio account in the companion's terminal prompt. The password prompt is masked. Keep the terminal running while creating videos. The companion polls only that account's jobs and uses the chosen official CLI on the same computer. It never receives or stores your provider password or login token. Generated MP4 files are uploaded to a private bucket and downloaded by your signed-in browser. You can attach JPG, PNG, WebP, or MP4 files up to 50 MB per scene; they remain private to your account. A clip is cropped to the vertical frame and loops if the scene is longer than the clip. Removing a media attachment from a scene does not yet delete its stored file. The Claude adapter has only passed a mock CLI test; its real paid-plan behavior is unverified.

For local web development, run `npm run dev` in another terminal from `apps/web`, then open `http://localhost:3000`. [`.env.example`](apps/web/.env.example) contains this product's public Supabase URL and publishable key. Never use a secret/service-role key in `NEXT_PUBLIC_` variables.

To render a text-only story directly from the terminal:

```bash
npm run render -- /path/to/reel-story.json output/reel.mp4
```

The first render downloads Remotion's headless Chromium. An example input is in [`apps/web/examples/quiet-reset.json`](apps/web/examples/quiet-reset.json). Output files are ignored by Git. Stories with private scene media must be rendered through the signed-in companion. Narration and timed captions remain later work.

If the official Codex CLI is installed and authenticated with a ChatGPT plan on your computer, you can generate a story in the local terminal:

```bash
npm run codex:story -- "A three-step desk reset for students before studying" output/study-reset.json
npm run render -- output/study-reset.json output/study-reset.mp4
```

The script runs Codex in a temporary directory with a read-only sandbox, validates its JSON, writes the requested file, and removes its temporary files. This local proof does not establish permission to sell customer access to ChatGPT plan usage through this product.

## Verified so far

- Production build and ESLint pass.
- Example video rendered and inspected at two scenes; `ffprobe` reports H.264, 1080 × 1920, 30 fps, and 20 seconds.
- Browser editing, scene selection, and draft recovery were exercised in the local app.
- A Codex CLI job completed under the development machine's ChatGPT login, returned valid storyboard JSON, and its 24-second output rendered and was visually inspected.
- The browser paired with the local companion, generated a storyboard through Codex, and downloaded a 28-second MP4. The file was probed and a frame inspected.
- A dedicated Supabase project has private project and job policies, a private render bucket, and a hosted Auth redirect. Two disposable accounts proved project and job isolation.
- A queued Codex job completed under the development machine's ChatGPT login; a queued render produced a 1.46 MB MP4 in private storage. A second account could not claim that job or download the MP4. Disposable accounts and the test video were removed.
- Bold and minimal layout variants rendered as H.264 1080 × 1920, 30 fps, and representative frames were visually inspected. They are still text-only templates rather than complete AI-generated videos.
- A private image and MP4 uploaded to separate scenes, then rendered through the hosted job flow. Exported image and video frames were inspected; a second account could not sign access to the files. Disposable accounts and uploaded media were removed.

This project is independent and is not affiliated with Ripping, Anthropic, OpenAI, or Meta.
