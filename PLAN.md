# Claude + Codex Reel studio: full product plan

## Product goal

Build a hosted product that anyone can join to research, script, create, edit, publish, and measure Instagram Reels. The first-class AI connections are customers' paid Claude and Codex/ChatGPT plans, with each customer using their own allowance. Other providers and API keys are later options. The app can be sold for its studio, rendering, storage, publishing, and workflow features where provider terms allow it. Its code, prompts, assets, name, and design will be original.

This is a full multi-user product. A customer can start on the website, install a companion when their chosen AI plan requires local execution, finish a Reel, and return later to manage posts and results. A local development build is only a step toward that release.

## Evidence and integration constraints (checked 2026-12-19)

- Ripping publicly describes research, scripting, production, publishing, analytics, and repurposing. Its authenticated workflow and internals have not been observed. https://www.getripping.com/
- Anthropic documents terms for including unmodified Claude Code in a product, with each end user authenticating and paying Anthropic directly. A Claude website identity login alone does not grant use of that customer's plan. https://code.claude.com/docs/en/legal-and-compliance and https://support.claude.com/en/articles/19079089-use-your-claude-account-to-sign-in-to-other-apps
- OpenAI documents Codex app-server as an integration surface. ChatGPT plan use in third-party software has a separate Sign in with ChatGPT authorization path. Commercial access is currently limited; its plan-usage terms include a no-charge requirement for that path. Do not promise paid-product access to a customer's ChatGPT/Codex subscription until commercial eligibility and terms are resolved. https://openai.com/index/unlocking-the-codex-harness/ and https://developers.openai.com/siwc/quickstart and https://openai.com/policies/sign-in-with-chatgpt-terms/
- OpenAI documents a Codex app-server route using a ChatGPT-plan OAuth token for approved Sign in with ChatGPT clients. That route does not itself establish our commercial eligibility. https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server and https://developers.openai.com/siwc/request-client-id
- API keys/usage are separate from consumer subscriptions. An Anthropic or OpenAI API key can be offered as a bring-your-own-billing connection, with appropriate secret storage; a paid chat plan must never be represented as an API key. https://support.claude.com/en/articles/12304248-manage-api-key-environment-variables-in-claude-code and https://help-lb.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan
- Meta offers Instagram publishing for supported professional accounts and Insights APIs, subject to the appropriate permissions and access levels. https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api and https://developers.facebook.com/docs/insights/overview

## Customer experience

1. Sign up to our product using email or a supported identity provider.
2. Create a workspace and brand profile. Choose an AI connection from the available options. Show what each connection needs, where it runs, and who pays for AI usage.
3. Enter a product, audience, goal, key points, and call to action. Research ideas or start from the customer's own idea.
4. Select an idea; generate hooks, an editable script, and a scene plan.
5. Choose a visual style and narration; preview, edit individual scenes, and render a vertical MP4.
6. Connect a supported Instagram professional account; approve and publish or schedule the Reel.
7. View post metrics, compare results, and turn a winner into another draft.
8. Manage team members, billing, connected accounts, exports, and deletion from settings.

## AI provider architecture

Use a provider-neutral task contract. The product asks for `generate_ideas`, `write_script`, `revise_script`, or `plan_scenes`; each adapter returns validated JSON in our own schema. Video composition and publishing are our code and do not depend on a particular model.

Connection types:

| Connection | Intended path | Release condition |
| --- | --- | --- |
| **Priority 1: Claude paid plan** | Customer installs our companion and signs in to unmodified Claude Code on their computer. Jobs for that user run there. | Validate current Anthropic commercial terms; test sign-in, limits, isolation, and background jobs. |
| **Priority 1: Codex/ChatGPT paid plan** | Develop a Codex app-server adapter and approved customer plan authorization flow. Keep the customer's runtime and requests within the permitted access model. | Obtain the required OpenAI commercial access and resolve the plan-usage no-charge requirement before selling this connection. |
| Later: Anthropic API | Customer provides their own API credential or a supported billing link; calls use that customer's billing. | Encrypted secret handling, per-user metering and limits. |
| Later: OpenAI API | Customer provides their own API credential; calls use that customer's billing. | Encrypted secret handling, per-user metering and limits. |
| Later: other providers | One adapter per documented, permitted integration (API or local runtime). | Confirm each provider's auth, plan eligibility, rate limits, and terms before listing it. |

The product must display an availability/cost label per connection. An unsupported subscription is not silently converted to paid API use. Users can switch between Claude and Codex per project; saved scripts and scene plans remain portable. Supporting both paid plans is a launch goal, not a claim of current access.

## System design

- **Web app:** React/TypeScript interface, responsive editor, project library, settings, publishing calendar, analytics, and billing pages.
- **Backend API:** authenticated workspace/project operations, provider routing, render job orchestration, Instagram integration, and webhooks.
- **Database:** PostgreSQL with tenant-scoped records for users, workspaces, memberships, brands, projects, versions, jobs, AI connections, Instagram connections, posts, and billing state.
- **Object storage:** originals, narration, thumbnails, and rendered videos with signed access and retention rules.
- **Queue and workers:** durable, idempotent jobs for AI tasks, rendering, publishing, insights sync, retries, and cancellation.
- **Video engine:** deterministic compositions with Remotion, preview in browser, render in isolated workers. Confirm commercial license before sale. https://www.remotion.dev/docs/render
- **Customer companion:** signed installer for plan-based local runtimes. It pairs to one customer/workspace, runs only explicitly scoped jobs, keeps provider credentials local, and can be disconnected. Provide status, logs without secrets, update controls, and an uninstall path.
- **Payments:** product subscription and metered product resources; AI provider charges stay clearly separate when the customer brings their own plan/key. Use verified payment webhooks and server-side entitlements.

## Delivery sequence and gates

**Current build priority (December 19):** Improve the core Reel before expanding provider connections. Scene editing, layouts, and private image/MP4 attachments are in place. Next: narration, timed captions, audio controls, clip trimming, output review, and a usable media library. Claude paid-plan testing, Higgsfield, Instagram, and billing remain release work, but they do not block core editor improvements. The numbered sections below describe all release gates rather than the order of the next commits.

### 0. Claude and Codex paid-plan proof

- Define the customer, initial use case, and pricing hypothesis.
- Confirm the Anthropic commercial path for customer-owned Claude Code sessions. Build a minimal local job against the user's own paid plan.
- Request/confirm the OpenAI commercial path for ChatGPT plan usage. Prototype Codex app-server with an eligible authorized account where available; test the actual plan debit, token refresh, and job boundaries.
- Record the monetization rules for each path. If Codex commercial access is unavailable, continue building the product while keeping public Codex-plan onboarding gated; do not replace it silently with API billing.
- Create a small original visual design and output-quality benchmark.

**Gate:** Claude plan access is verified, Codex plan access has a documented approved path or explicit blocker, and a sample Reel quality bar is documented. Public launch with both paid plans requires both paths to clear their release conditions.

### 1. Multi-user foundation

- Hosted app, sign-up/login, workspace creation, role-based access, project/asset storage, and deployment pipeline.
- Job system with state transitions, retries, timeouts, cancellation, and tenant isolation.
- Billing skeleton and connection settings.

**Gate:** two test users cannot see or alter each other's projects, files, jobs, or connections; a new user can sign up on the deployed staging site.

### 2. Claude + Codex connections

- Build the customer companion and Claude Code adapter first.
- Build the Codex app-server adapter and authorization flow under the permitted OpenAI access path.
- Run the same `generate_ideas`, `write_script`, `revise_script`, and `plan_scenes` tasks through each provider and validate the returned schema.
- Test provider switching, usage limits, disconnects, expired credentials, and worker offline behavior.

**Gate:** both advertised plan connections complete the same end-to-end AI task under their own customer identities, subject to the commercial access condition above.

### 3. Complete creation workflow

- Brief -> ideas -> script -> scene plan -> editable preview -> narration -> rendered MP4.
- One polished original style first, then additional styles and brand presets.
- Project/version history, scene-level revisions, upload support, failure recovery, and export.

**Gate:** three different customers can each make a finished Reel from a fresh brief without developer intervention; renders are playable, legible, timed, and downloadable.

### 4. Instagram publishing and analytics

- Meta app setup, professional-account OAuth, secure token refresh/revocation, publish approval, scheduling, and media-status tracking.
- Insights sync, metrics dashboard, and repurposing from an existing project or post.
- Apply for necessary Meta access/app review before opening this to customers beyond test accounts.

**Gate:** a customer can connect their own eligible account, publish a Reel, and see available post metrics without manual operator work.

### 5. Commercial release

- Self-serve checkout, plan limits, onboarding, help content, account export/deletion, support process, monitoring, backups, abuse controls, and security review.
- Verify deployment, billing, account separation, installation/update behavior, and rollback on staging and production.
- Launch to a small paid cohort, measure successful first Reel, time to first publish, render failure rate, cost per Reel, retention, and support load.

**Gate:** an unrelated customer can discover, purchase, connect an eligible AI provider, create, publish, and analyze a Reel without our help.

## Main risks to manage

1. **Codex paid-plan commercial access is a launch dependency.** OpenAI limits the supported authorization path, and its plan-usage terms need to fit the product's pricing. We must resolve this before advertising Codex paid-plan support.
2. **Reel quality drives adoption.** The scene renderer and editorial controls need more attention than the number of AI models.
3. **Customer credentials and content are sensitive.** Enforce per-tenant authorization on every read/write/job and keep secrets out of prompts, logs, and exports.
4. **Local workers are operationally complex.** Handle offline devices, interrupted jobs, versioning, code signing, and safe updates.
5. **Instagram integration has external gates.** Account type, Meta permissions, app review, media requirements, and API changes can affect launch.
6. **Unit economics need measurement.** Rendering, storage, voice, support, and payment costs remain ours even if AI usage is billed to customers.

## Immediate next build artifact

Create a production-shaped repository with the web app, backend, database schema, jobs, storage abstraction, provider interface, and a working original Reel renderer. The first integration tests should use customer-owned Claude and Codex paid plans where permitted. Deploy staging early and exercise it with two separate accounts. Then grow it through the gates above. Do not describe it as launched with both plans until both sign-in and end-to-end jobs work for unrelated customers under supported commercial terms.
