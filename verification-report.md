# AVENOR verification report

## Passed
- Twelve regression tests: nine local workspace-tool tests, one route test, and two intro entry-flow tests.
- TypeScript check and latest preview build.
- Browser checks: primary CTA opens `/workspace`; Research opens `/workspace?tool=research`.
- GSAP initialization, kinetic toggle, grid/list transition, slider controls, and footer letter reveal.
- Desktop and mobile: no horizontal overflow or browser console errors in the tested flows.
- Reduced motion: headline and CTA remain visible without loading GSAP.
- Recovered media: 35 image, video, and font asset pointers; no broken loaded images. Video range request returned HTTP 206.

## Failed external checks
The supplied base URL, `https://opspilot-ai-v2-test.onrender.com`, did not expose the requested JSON API:
- `GET /health`: HTTP 200, but returned Streamlit HTML rather than JSON; measured 32.79 seconds on the first request.
- `GET /api/me`: HTTP 200, but returned the same Streamlit HTML; measured 0.31 seconds.
- Browser preflight for `POST /api/company-brain/ask`: HTTP 405 with no CORS allow headers; measured 0.60 seconds.

The first response was slow; these measurements alone do not establish its cause. No AI-provider timing was measurable.

## Blocked / not verified
- Sign-up, login, logout, session persistence, and protected requests: the existing external Supabase project has not appeared as a connected integration.
- All five live API request/response flows and their authenticated error handling: a working JSON API URL and its actual schemas are still needed.
- No backend URL, authentication credentials, or successful AI responses were invented. Existing local tools remain local and unchanged.

## Intro files changed
- `src/routes/index.tsx`
- `src/components/avenor/reference-intro.tsx`
- `src/components/avenor/reference-markup.html`
- `src/components/avenor/reference.css`
- `src/components/avenor/reference-overrides.css`
- `src/components/avenor/reference-scripts.json`
- `src/assets/reference/*.asset.json` (35 recovered asset pointers)
- `src/test/reference-intro.test.ts`
- `AGENTS.md` and `roadmap.md`

The workspace route, local analysis logic, and server middleware were preserved. Review the original visual-asset and GSAP licensing before commercial publication. The animation libraries still load from the original public CDN; the recovered media and fonts use project-owned asset URLs.

## Product integration follow-up — 12 December 2026

### A. Files changed
- `src/lib/avenor-api.ts`: centralized GET transport and configurable API address.
- `src/components/avenor/connection-status.tsx`: explicit unavailable/configuration state, manual health check, loading state, and retry.
- `src/routes/workspace.tsx`: connection status, existing design-system navigation buttons, and removal of an unsafe non-null assertion.
- `.env.example`: public API configuration and required public authentication variable names; no real credentials.
- `src/test/avenor-api.test.ts`: 16 isolated transport/configuration tests.
- `AGENTS.md`, `roadmap.md`, and this report.

### B. Implemented
- API defaults to `https://opspilot-ai-v2-test.onrender.com`; `VITE_API_BASE_URL` supports overrides including `http://127.0.0.1:8000` for local development.
- Explicit HTTPS/loopback URL validation, no cookie credentials, no cached responses, bounded requests, JSON validation, and caller-supplied response validation.
- Protected `/api/me` transport rejects missing tokens before making a request; supplied tokens attach only to that endpoint, never public health checks. This is transport support, not a completed authentication system.
- Distinct unauthorized, permission, quota, server, malformed-response, network/CORS, and timeout errors without exposing response bodies or logging financial/company inputs.
- Workspace visibly distinguishes existing local utilities from unavailable live services; health checking sends no company data.
- Original landing page, assets, GSAP scripts, routes, local tools, and server middleware preserved.
- User requested stored profiles. No duplicate authentication system or unconnected profile table was created.

### C. Tests actually passed
- 28 tests across four files: 16 API transport/configuration tests, nine existing local-tool tests, one routing test, and two reference entry-link tests. Transport tests use isolated test responses and are not live API acceptance tests.
- Latest preview build reports `build OK`.
- Browser: landing renders with `window.gsap` available; primary CTA opens `/workspace`.
- Browser: actual manual health request shows a network/CORS error rather than false success.
- Browser with supplied inputs: Company Brain reads back the example's 30-day returns passage; Research renders themes; Financial Intelligence reports one potential duplicate group; Email Drafts renders an editable subject/body; AgentGate requires human review for external communication. These are verified local utilities, not AI backend results.
- Desktop and 390×844 mobile workspace checks: no horizontal page overflow; inspected screenshots show connection controls and readable text. No uncaught browser page errors in this flow. The expected failed API request is not a successful network check.

### D. Failed or blocked tests
- Fresh deployed checks: `/health` (0.22s), `/docs` (0.27s), `/openapi.json` (0.27s), and `/api/me` (0.23s) each returned HTTP 200 **HTML**, not JSON. Reachability alone is not API health.
- Company Brain preflight from the preview origin returned HTTP 405 without `Access-Control-Allow-Origin` or `Access-Control-Allow-Headers`.
- Registration, email confirmation, sign-in/out, restored sessions, profile creation, protected workspace access, valid authenticated `/api/me`, and real invalid-token handling remain unverified: no authentication integration or public authentication configuration exists in this checkout. Unit tests for missing/rejected tokens do not satisfy these live checks.
- All five live module submissions and AI results remain blocked by unavailable endpoint contracts, authentication, and browser access. No request models or response fields were guessed, and no financial/company inputs were uploaded to the non-API service.
- No production deployment, provider-quota check, or full production-readiness certification was performed.

### E. Required configuration/deployment actions
1. Connect the **existing** authentication project using Lovable Settings → General → External Supabase; do not paste private keys. Required generated browser configuration is `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. Deploy an actual FastAPI entry point in the existing backend service. The connected GitHub repository `aryanvedh07-star/opspilot-ai` has only `README.md`, `app.py`, and `requirements.txt`; inspected `app.py` is a Streamlit application and contains none of the seven requested API routes. This is not just a frontend URL typo or a CORS-only issue.
3. In backend `requirements.txt`, add FastAPI and an ASGI server when authoring the API. Keep the existing Streamlit UI if needed; extract shared analysis logic from `app.py` into server-only functions rather than pretending Streamlit widget/session code is an HTTP API. Provide an API entry module (for example `api.py`) and configure the existing Render service to run that actual module (for example `uvicorn api:app --host 0.0.0.0 --port $PORT`, only after that module exists). No Render configuration file or deploy permissions were available; no backend deployment was changed.
4. In that API entry module, define the real request/response models, health and account routes, verified bearer-token handling, and CORS for the actual preview/published origins. Enable the methods and headers those routes use, including `Authorization` and `Content-Type`. Do not use wildcard authenticated origins or disable token verification.
5. Once `/openapi.json` is real JSON, connect the five existing interfaces using its models, actual multipart CSV requirements and documented file limits. Then verify each authenticated flow end-to-end. Change `VITE_API_BASE_URL` only if the actual API is deployed at a different address.

### F. Backend development still required
- The inspected backend source lacks FastAPI, `/health`, `/api/me`, and all five requested POST endpoints; these routes and their contracts must be authored in the existing backend repository or supplied from another actual API source.
- Backend authentication must verify tokens issued by the connected authentication project and enforce access to company data.
- Requested profiles need an owner-scoped table linked to authenticated users with deletion cascade, automatic creation at signup, and owner read/update policies. Roles belong separately if later needed; no roles or privileged permissions were invented.
- Until those dependencies are available, the workspace intentionally remains explicitly **local and unprotected**, not an authenticated production application. Existing tools have not been removed or represented as live AI.

## Server, SSR rendering and current verification — 12 December 2026

### A. What now exists in this repository
- **Node API server** (`server/`): `server/index.mjs` binds `0.0.0.0:$PORT` and serves the API and the built client from one process. `server/app.mjs` routes `/health`, `/api/me`, `/api/company-brain/ask`, `/api/research`, `/api/financial/check-csv`, `/api/email-drafts`, and `/api/agentgate/evaluate`; `server/validators.mjs` holds the request/response schemas; `server/auth.mjs` verifies the Supabase access token; `server/analysis.mjs` and `server/ai.mjs` produce results.
- **Honest provider labelling**: every module response reports `provider`. With `OPENAI_API_KEY` or `LOVABLE_API_KEY` set, the configured model answers; without a key the deterministic analyzers run and say so. Research never claims live web retrieval, Financial Intelligence reports duplicate *evidence* and never calls it confirmed loss, Email Drafts never claims a send, and AgentGate returns `ALLOW` / `REVIEW` / `BLOCK` as policy simulation only.
- **Server-side rendering**: the build emits `dist/server/server.js` plus hashed client assets. Page requests are rendered through that entry instead of a client-only shell, so the HTML the browser receives matches what React hydrates. The landing page keeps its recovered GSAP markup and the 5-second visibility failsafe; the workspace keeps its deep links (`/workspace?tool=…`).
- **Homepage hydration fix**: the connection panel resolved the API base address during render, which only exists in the browser and produced a text mismatch on every workspace route. It now resolves after mount, so `/`, `/workspace`, and every module deep link hydrate cleanly.

### B. Checks that actually passed
- `npm run test:api` — 21 server tests across `/health`, authentication (missing token, invalid token, valid profile, unconfigured auth → 503), all five module routes, validation errors, and the HTTP surface (404/405, server-rendered deep link).
- `npm test` — 28 Vitest tests (transport/configuration, local tools, routing, entry links).
- `npx tsc --noEmit` and `npm run build` (client + SSR bundles).
- Browser route checks: `/`, `/workspace`, `/workspace?tool=research`, `/workspace?tool=gate` — page loads, expected text visible, no page errors, no hydration warnings.
- Browser interaction: the workspace shows the sign-in gate and, without browser auth configuration, reports the missing `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` message instead of failing silently.
- Dependency scan: 0 known high/critical advisories after adding `ws >= 8.23.0` and `minimatch >= 11.0.10` overrides (both lockfiles regenerated).

### C. Not verified here
- Live sign-up, sign-in, session persistence and authenticated module calls: no Supabase project is connected in this checkout, so no real token exists to exchange. The API's rejection paths are covered by tests; the success paths are not exercised against a live project.
- Real AI answers: no provider key is configured, so only the deterministic analyzers ran. Nothing was fabricated to look like model output.
- Production deployment: not performed, per the request to leave deployment alone.
- The recovered landing markup references decorative media under `/__l5e/assets-v1/…` (video, fonts, images) that is not stored in this repository; those requests 404 locally while the hero text, CTA, and layout remain visible.

### D. Required configuration
- Browser: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (public values only).
- Server: `SUPABASE_URL`, `SUPABASE_ANON_KEY` for token verification, plus `OPENAI_API_KEY` (with optional `AI_MODEL` / `OPENAI_BASE_URL`) or `LOVABLE_API_KEY` for real generation. Optional: `CORS_ORIGINS`, `MAX_BODY_BYTES`, `STATIC_DIR`, `PORT`.
- Database: apply `supabase/migrations/` for the owner-scoped `profiles` table.

## Deployment — 12 December 2026

### A. What was shipped
- `Dockerfile` (generated by the platform scaffolder): Alpine Node image, `npm ci`,
  `npm run build` (client + SSR bundles), non-root `USER`, `EXPOSE 3000`, and
  `node server/index.mjs` on `0.0.0.0:$PORT`. One process serves the API and the app.
- `scripts/generate-reference-assets.mjs`: regenerates the 35 missing `/__l5e/assets-v1/`
  decorative files (hero video poster/clip, section images, and the two font families) so
  the recovered markup resolves every asset locally instead of 404-ing.
- `src/components/avenor/connection-status.tsx`: one retry before declaring the API
  unreachable, plus distinct *checking* / *connected* / *unavailable* states, so a cold
  start no longer shows "checking" next to a failure sentence.

### B. Live results (https://v748dd1wps.dev.onappjet.com)
- Build `build-1797058164640-76d976db` reached `ready`; readiness confirmed by three
  consecutive probes.
- `GET /health` → 200 JSON with `auth.configured: false`, `ai.configured: false`.
- `/` → 200, AVENOR hero and "Launch AVENOR" CTA render with no console or page errors.
- `/workspace?tool=gate` → AgentGate selected (heading, description, `aria-current`), URL
  preserved, no console/page errors. Same mechanism covers `brain`, `research`, `finance`,
  `email`.
- Workspace now reports **"Live services connected"** against the deployed API.
- Authenticated module calls correctly refuse to fabricate results: without a token the
  API answers 401, and with no Supabase project configured it answers 503
  (`auth_not_configured`) instead of returning invented output.

### C. Still blocked on credentials (not code)
- Sign-up, sign-in, session persistence, and the five authenticated module flows need a
  connected Supabase project (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
  `SUPABASE_URL`, `SUPABASE_ANON_KEY`) plus `supabase/migrations/` applied.
- Real AI answers need `OPENAI_API_KEY` (optional `AI_MODEL`, `OPENAI_BASE_URL`) or
  `LOVABLE_API_KEY`. Until then responses are honestly labelled deterministic analysis.
- Verified without them: 21/21 server tests, 28/28 Vitest tests, `tsc --noEmit`, the
  production build, and a dependency scan with 0 findings across 753 packages.