# Reel Studio

An original, early-stage project for creating and publishing Instagram Reels with customer-connected AI providers. The first provider targets are customer-owned Claude and Codex/ChatGPT plans, subject to each provider's integration and commercial terms.

## Status

Reel Studio is an early-access creation app. It supports email/password accounts, private cloud-saved projects, editable scenes, three color palettes, live preview, and JSON export. A paired local companion uses the customer's installed Codex CLI for storyboard generation and renders a 1080 × 1920 H.264 MP4 for browser download. The site is prepared for GitHub Pages hosting and uses a dedicated Supabase project for Auth and Postgres. This is **not yet the complete commercial product**: Claude, media uploads, narration, Instagram publishing, analytics, billing, and a signed companion installer are still to build.

- [Product and build plan](PLAN.md)
- [Public product research](PRODUCT_RESEARCH.md)
- [Technical due diligence and launch gates](TECHNICAL_DUE_DILIGENCE.md)

## Use the app

The web app is deployed to GitHub Pages when its workflow passes. To use AI generation or MP4 export from your own Codex plan, install Node.js and the official Codex CLI, sign in to Codex on your own computer, and run from `apps/web`:

```bash
npm ci
npm run companion
```

The companion prints a one-time pairing code. Paste it into the website's **Codex + video rendering** panel. The pairing token stays in that browser session. The companion listens only on `127.0.0.1` and allows the local development site and this repository's GitHub Pages origin. It does not receive the Codex login token. Keep the terminal running while creating videos.

For local web development, run `npm run dev` in another terminal from `apps/web`, then open `http://localhost:3000`. Add the dedicated Supabase URL and publishable key to `apps/web/.env.local` using [`.env.example`](apps/web/.env.example) as the template. Never use a secret/service-role key in `NEXT_PUBLIC_` variables.

To render a downloaded story directly from the terminal:

```bash
npm run render -- /path/to/reel-story.json output/reel.mp4
```

The first render downloads Remotion's headless Chromium. An example input is in [`apps/web/examples/quiet-reset.json`](apps/web/examples/quiet-reset.json). Output files are ignored by Git. The current composition is silent and text based; voice, footage, and user uploads are later work.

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
- A dedicated Supabase project has `projects` table ownership policies. Two disposable authenticated users proved that the second user cannot read, update, or delete the first user's project; the test accounts were removed.

This project is independent and is not affiliated with Ripping, Anthropic, OpenAI, or Meta.
