# Technical due diligence — 2026-12-19

This document records verified integration behavior and explicit unknowns before application code is written. It is a release gate, not a claim that the product works yet.

## Paid-plan connections

### Claude

- Anthropic allows an end user to sign in to the **unmodified Claude Code binary** with their own subscription in a third-party product under its stated conditions. It also says developers may not offer their own Claude.ai login or collect/intermediate subscription credentials. Its commercial terms apply to preinstalling or running Claude Code in a product. Source: https://code.claude.com/docs/en/legal-and-compliance
- The documented non-interactive path is `claude -p` with machine-readable JSON and optional JSON Schema output. A successful process exit is insufficient by itself: check `is_error` and the presence of `structured_output`. Source: https://code.claude.com/docs/en/headless
- **Important trap:** `--bare` does not use the customer's Claude subscription login. It requires API billing. We must not use it for this connection. Without bare mode, customer hooks, project settings, and MCP servers may load automatically, so the worker needs a dedicated Claude configuration and a restricted working directory/tools. Source: https://code.claude.com/docs/en/headless
- The `--tools ""` flag disables built-in tools; `--disallowedTools "mcp__*"` can deny MCP tools. We should use a text-only task with a fixed JSON schema for early AI steps, then let our own renderer handle media. Source: https://code.claude.com/docs/en/cli-reference
- The Claude queue adapter and schema validation are implemented and passed a mock CLI test. Live Claude integration is **not yet tested here**: `claude` is not installed on the current machine. Do not mark it working until an end-to-end job runs under a dedicated user login without API-key fallback.

### Codex / ChatGPT

- OpenAI documents Codex app-server for applications that need a persistent agent session. Its separate Sign in with ChatGPT flow can authorize eligible users to apply a ChatGPT plan. Source: https://developers.openai.com/blog/codex-as-a-platform and https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server
- OpenAI currently offers commercial SIWC access to selected partners. A published OAuth client must be reviewed before unrelated customers can sign in. Source: https://developers.openai.com/siwc/request-client-id
- Current SIWC plan-usage terms require that persistent tokens stay local under the user's control, requests originate from a user-controlled runtime, and users can use their ChatGPT plan through the app without paying us or upgrading. This directly affects our paid-product design. Source: https://openai.com/policies/sign-in-with-chatgpt-terms/
- The Codex app-server OAuth integration requires token renewal and process restart; a model list is not proof of entitlement. Check for a completed inference turn. Source: https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server
- On this development machine, `codex-cli 0.163.0` is installed and `codex login status` reports ChatGPT login. A local `codex exec` job completed in an isolated temporary working directory with a read-only sandbox, returned schema-valid JSON, and produced a rendered 24-second Reel. This proves a local generation path, **not** a claim that we can offer the plan to paying customers. Commercial access and pricing terms remain a blocker for public plan onboarding.

## Generated footage with Higgsfield

- A useful future pipeline is Claude/Codex for story and shot prompts, Higgsfield for selected clips, and our renderer/editor for assembly. The user must be able to review and replace each clip before export.
- Higgsfield's MCP/CLI use a user's website plan credits, while its developer API is a separate prepaid product. The API is the documented route for generation inside a customer-facing product; it uses server-side credentials, asynchronous jobs, and model-specific pricing. A website subscription does not fund API requests. Sources: https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api and https://docs.higgsfield.ai/docs/help/faq
- No Higgsfield key or funded account is available here, so integration and output quality are untested. Do not imply Getripping uses Higgsfield: its public documentation names Claude Code, HeyGen, and ElevenLabs, not Higgsfield. Source: https://docs.getripping.com/security

## Instagram

- Meta's official API collection documents the Reel flow: serve a compatible MP4/MOV URL, create a `REELS` media container, poll until `FINISHED`, then publish the container. Recommended aspect ratio is 9:16; H.264/HEVC video and AAC audio are supported. Source: https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api
- Instagram professional accounts are the supported account type for publishing through this API. Meta's Insights APIs require relevant permissions and may require Advanced Access, App Review, and Business Verification for a customer-facing product. Sources: https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api and https://developers.facebook.com/docs/insights/overview
- We have **not verified** a current official API route to publish Instagram *trial Reels* from a third-party app. Ripping advertises it, but we must not promise it until a test account and official documentation confirm the path.
- Researching arbitrary creators' top Reels is a separate data-access problem. Meta lists Business Discovery and Hashtag Search with rate limits; the Instagram API does not amount to unrestricted public analytics. We need a permitted data source and an accuracy test before promising automated competitor research. Source: https://developers.facebook.com/docs/graph-api/overview/rate-limiting/

## Rendering, licensing, and quality

- Remotion supports React-based preview and server rendering. Its current Free License covers individuals and teams of up to three, including a SaaS; a larger company using automation needs a Company License, currently $0.01 per render with a $100/month minimum. This must be included in unit economics before scaling. Sources: https://www.remotion.dev/docs/render and https://www.remotion.dev/docs/license/faq
- FFmpeg licensing depends on how it is built and distributed; optional GPL components change obligations. Review the chosen binary before bundling a customer companion. Source: https://www.ffmpeg.org/legal.html
- Product quality gate: render at least ten diverse briefs across three styles; inspect full videos for pacing, legibility, safe zones, caption timing, narration, audio levels, and visual consistency. Probe every export with `ffprobe`; validate codecs, duration, dimensions, and file integrity. A render job is successful only after these checks pass.

## Architecture decision

Build a hosted web app and backend with tenant-scoped PostgreSQL records, durable jobs, object storage, and isolated video workers. The customer's local companion is required only for plan-based providers. AI adapters return our own validated structured idea/script/scene data. Rendering uses our own deterministic compositions. Instagram connections and scheduled publishing run in the hosted service.

Supabase Auth/Postgres is a candidate for the first release. Its SSR helper is currently beta, so versions should be pinned; database RLS and grants must both be configured and tested for each exposed table. Sources: https://supabase.com/docs/guides/auth/server-side and https://supabase.com/docs/guides/database/postgres/row-level-security

## Implementation gates

1. Build and test the provider-neutral schema and one high-quality Reel composition without relying on external credentials.
2. Prove a Codex local text job under a customer-owned plan and confirm where credentials and job data reside. **Local job passed on the development account; credential boundary and unrelated customer test remain.**
3. Install Claude Code only from Anthropic's official source, use a dedicated local configuration, and prove a subscription-billed structured-output job. Do not use `--bare` or silently fall back to API billing.
4. Test two separate accounts against database policies, storage access, job ownership, and companion pairing before inviting users.
5. Test Instagram publishing and metrics on an eligible test account before submitting for the access needed by unrelated customers.
6. Resolve OpenAI commercial plan access and pricing before claiming that paying customers can connect their Codex plan.
7. Verify rendering quality, job recovery, security, and billing on staging before any public launch.

## Current blockers

- No Claude Code installation or authenticated Claude test account on this machine.
- No approved commercial SIWC client for Codex plan use in this product.
- No Meta developer app/test Instagram professional account connected to this project.
- A dedicated Supabase project is active. Project and job ownership, atomic job claiming, private render storage, and cross-account isolation passed integration tests. GitHub Pages is live. The hosted site's browser controls still need a manual signed-in end-to-end test.
