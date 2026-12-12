# Project memory

## Product intent & audience

- AVENOR: premium AI workspace app (frontend in Vite + React) presenting an existing imported repository — never replace or recreate its design.
- Core surface: a homepage leading to a workspace with five tools — Company Brain, Research, Financial Intelligence, Email Drafts, AgentGate.
- Intended stack: frontend talks to a FastAPI backend (expected at `https://opspilot-ai-v2-test.onrender.com`) and Supabase auth via browser-safe keys.

## Brand personality & voice

- Premium, polished, dark-themed product; user-facing copy (e.g., workspace connection panel) explains blockers to visitors directly.

## Visual design & UX direction

- Premium dark theme with GSAP entrance animations (loaded from public CDN) revealing page content via a `data-start="hidden"` wrapper (`visibility: hidden` → GSAP `autoAlpha: 1`).
- Homepage hero CTA "Launch AVENOR" → `/workspace`, plus tool-specific links deep-linking into workspace tools.
- Reduced-motion users get static reveal via CSS (exempt from hidden state).
- Patterns to prefer: additive fixes that preserve animations and existing files; failsafes that don't alter animation when it works.

## Decisions, constraints & rationale

- Homepage "missing button" root cause: entire page starts hidden and is only revealed by GSAP CDN scripts; the overrides CSS re-set `visibility: hidden` after the recovery rule in `reference.css`. Fixed with a 5s failsafe reveal in the homepage component when GSAP hasn't taken over.
- Backend blocker (verified live, multiple probes): the Render URL serves Streamlit HTML at `/health`, `/docs`, `/openapi.json` — no FastAPI API exists there yet. The five module request/response contracts are therefore unverifiable; integration must not fabricate endpoints or responses. Frontend transport is ready and strictly validates JSON once backend is live.
- Auth blocker: no browser-safe Supabase credentials (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) exist in the checkout; auth cannot be wired without them (expected via hosted external-Supabase settings). Never fabricate keys.
- Tooling: bun is required — npm crashes on this lockfile. Tests (28) and production build both pass.
- Do not publish until build and configuration are checked; nothing has been published.

## Open questions & assumptions

- When will the FastAPI backend actually be deployed (replacing the Streamlit response at the Render URL)? Frontend is waiting to verify the five module contracts.
- Where will Supabase browser-safe keys come from (external settings connection vs. `.env`)?
- Assumption: the five workspace tool routes and homepage/workspace structure should remain as-is while awaiting backend contracts.