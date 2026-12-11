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