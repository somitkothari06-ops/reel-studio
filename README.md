# Reel Studio

An original, early-stage project for creating and publishing Instagram Reels with customer-connected AI providers. The first provider targets are customer-owned Claude and Codex/ChatGPT plans, subject to each provider's integration and commercial terms.

## Status

The first working slice is a local storyboard editor and vertical video renderer. It supports editable scenes, three color palettes, browser draft recovery, a live preview, and JSON export. The renderer produces a real 1080 × 1920 H.264 MP4. A local Codex CLI job can generate validated story JSON using this machine's ChatGPT login. This is not yet a hosted, multi-user product: login, customer AI onboarding, narration, uploads, Instagram publishing, analytics, and billing are still to build.

- [Product and build plan](PLAN.md)
- [Public product research](PRODUCT_RESEARCH.md)
- [Technical due diligence and launch gates](TECHNICAL_DUE_DILIGENCE.md)

## Run the prototype

Node.js and npm are required. From `apps/web`:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Edit the example story and use **Export story** to save its JSON. To render a downloaded story, from `apps/web` run:

```bash
npm run render -- /path/to/reel-story.json output/reel.mp4
```

The first render downloads Remotion's headless Chromium. An example input is in [`apps/web/examples/quiet-reset.json`](apps/web/examples/quiet-reset.json). Output files are ignored by Git. The example composition is silent and text based; voice, footage, and user uploads are later work.

If the official Codex CLI is installed and authenticated with a ChatGPT plan on your computer, you can generate a story in the local terminal:

```bash
npm run codex:story -- "A three-step desk reset for students before studying" output/study-reset.json
npm run render -- output/study-reset.json output/study-reset.mp4
```

The script runs Codex in a temporary directory with a read-only sandbox, validates its JSON, writes the requested file, and removes its temporary files. This local proof does not establish permission to onboard customers commercially through their ChatGPT plans.

## Verified so far

- Production build and ESLint pass.
- Example video rendered and inspected at two scenes; `ffprobe` reports H.264, 1080 × 1920, 30 fps, and 20 seconds.
- Browser editing, scene selection, and draft recovery were exercised in the local app.
- A Codex CLI job completed under the development machine's ChatGPT login, returned valid storyboard JSON, and its 24-second output rendered and was visually inspected.

This project is independent and is not affiliated with Ripping, Anthropic, OpenAI, or Meta.
