# Ripping product study — 2026-12-19

## Investigation boundary

Reviewed the current public marketing page, release notes, security page, privacy page, terms, normal sign-up screen, public search results, and GitHub repository listings. No Ripping account was created, no payment was made, no software was installed, and no private endpoint, package, prompt, or network traffic was inspected. The sign-up screen requires an email/password or Google sign-in, acceptance of Terms/Privacy, email verification, and then payment selection. Thus the authenticated product and video quality remain untested.

Ripping's current Terms explicitly prohibit using its service or non-public materials to build a competing product and prohibit deriving its code, prompts, or methods. Do not obtain an account for competitive inspection or analyze its installed worker without permission from the owner. A separate product can be designed from general customer needs, public descriptions, and our own implementation. Source: https://docs.getripping.com/terms (sections 5.6–5.7 and 8.2–8.3).

## What the product publicly offers

1. **Research and ideas.** Find creators and high-performing Reels in a niche, save examples, compare each post to its creator's normal performance, and turn an idea into a hook aimed at a saved target customer. The privacy page says the research feature reads public Instagram pages on the customer's paired computer. These are company descriptions, not independent verification. Sources: https://www.getripping.com/ and https://docs.getripping.com/privacy
2. **Scripts.** Generate and revise scripts based on the idea and the customer's audience/product context. The site claims a proprietary script engine and data from “40M winners”; that training/data claim has not been independently checked. Source: https://www.getripping.com/
3. **Video production.** Generate edited Reels with motion graphics, captions, music, voice, and optional presenter avatar. The style gallery and release notes describe many premade styles, user-defined styles from reference video/keyframes, custom colors/fonts, and videos built from the customer's own recorded footage. The release notes describe filler-word removal, sound cleanup, HDR handling, and scene reuse for variations. Sources: https://www.getripping.com/ and https://www.getripping.com/updates
4. **Voice and language.** Local voices are offered without an ElevenLabs key; ElevenLabs voices and HeyGen avatars are optional customer-owned integrations. Recent release notes mention Hindi, Japanese, Greek, Arabic, voice pitch, translation, and two-voice scripts. Sources: https://www.getripping.com/updates and https://www.getripping.com/security
5. **Publishing.** Connect Instagram and post or schedule Reels, including trial Reels according to the site. Terms also describe an Autopilot mode that can generate and publish within customer-selected hours without approving each post. This behavior was not tested. Sources: https://www.getripping.com/ and https://docs.getripping.com/terms (section 14)
6. **Results and iteration.** Dashboard for views, reach, followers, engagement, and top posts; repurpose winners into new hooks, videos, and carousels. “Virality Brain” advertises a pre-post retention estimate and timestamped suggestions. The Terms call these estimates, not guarantees. Sources: https://www.getripping.com/ and https://docs.getripping.com/terms (section 16)
7. **Multi-user and product extras.** Growth plan advertises sub-accounts, multiple connected Instagram accounts, community/coaching, mobile web app, and view-based badges. The current public page lists $99/month after seven free days, plus a done-for-you service. Prices and limits may change. Source: https://www.getripping.com/

## How it appears to operate

- The website holds the account, dashboard, Instagram connection, scheduling, and job control. A paired worker on the customer's Mac, Ubuntu machine, or Windows WSL runs in the background to do writing, research, and video rendering with the customer's own Claude Code plan. This is based on Ripping's description and terms, not inspection of the worker. Sources: https://www.getripping.com/security and https://docs.getripping.com/terms
- Setup reportedly installs its own Node.js, ffmpeg, browser engine, and unmodified Claude Code command-line program. The worker keeps ElevenLabs/HeyGen credentials local; the Instagram token is stored by the website. Sources: https://docs.getripping.com/terms and https://www.getripping.com/security
- The release notes describe signed updates, job pickup, resume/retry behavior, and simpler fallback renders when a job stalls. These operational details are important to a comparable user experience. Source: https://www.getripping.com/updates

## Public code and access findings

- Searches of the public web, GitHub repository search, and npm-oriented search found **no verified official public source repository** for this Reel product. This is a bounded search result, not proof that no public code exists.
- `pothje/getripping` on GitHub is a third-party Turkish comparison app; its metadata names “Getripping vs. PulseBoost AI” and its package is a generic React/Gemini app. It is not evidence of Ripping's source. https://github.com/pothje/getripping
- `Camby-Ai/trial-reels-guide` is an independent setup guide; its README says the tool is not theirs and links to Ripping. https://github.com/Camby-Ai/trial-reels-guide
- Normal public access reaches sign-up, followed by verification/payment selection. The 7-day trial may permit ordinary customer use, but the current Terms prohibit using the service or non-public materials for competitive reconstruction. No account was created.

## Feasibility for our product

**Yes, an independently built product with comparable customer outcomes is technically possible.** The necessary subsystems are known: audience/idea research, structured script generation, scene planning, video rendering, voice/avatar integration, Instagram publishing, analytics, subscriptions, and a reliable customer worker or hosted render fleet. We do not need Ripping's private code to implement those functions.

**It is a substantial product, not a prompt wrapper.** The highest engineering and product risks are consistent video quality across styles, job recovery, managing local workers and plan limits, safe third-party account connections, the research data path, Instagram platform approvals, and proving that the content produces value for customers. Ripping's release notes show repeated fixes in rendering, resume logic, captions, cross-platform support, and permissions, which supports treating these as major work areas.

**Our additional Codex-plan requirement remains a separate launch dependency.** Anthropic publishes a route for customer-authenticated Claude Code in third-party products. OpenAI's current Sign in with ChatGPT plan-use flow is limited for commercial partners and has a no-charge requirement for plan usage; it needs resolution before promising that a paid customer can use their Codex/ChatGPT subscription in our product. Sources: https://code.claude.com/docs/en/legal-and-compliance, https://developers.openai.com/siwc/quickstart, and https://openai.com/policies/sign-in-with-chatgpt-terms/

## Implications for our build plan

- Build an original product around the customer's end-to-end outcome, including research, editing, publishing, analytics, and failure recovery.
- Treat the first style and its output quality as a release gate; style count alone is not a differentiator.
- Keep Claude and Codex as separate adapters and make provider eligibility explicit.
- Use public product claims as a feature checklist, not as proof of quality or internal design. Validate our own product with customers and our own output samples.
