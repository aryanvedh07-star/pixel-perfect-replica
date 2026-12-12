# AVENOR

Premium AI business operations workspace: a GSAP-animated landing page leading to a
workspace with five server-backed modules — Company Brain, Research, Financial
Intelligence, Email Drafts, and AgentGate (policy simulation).

## Architecture

- **Frontend**: Vite + React (TanStack Router/Start), premium monochrome design, GSAP
  reference animations on the homepage with a 5-second visibility failsafe.
- **Authentication**: Supabase email/password (`src/lib/auth-context.tsx`). Sessions
  persist in the browser; the workspace requires sign-in to use the live modules.
- **Database**: Supabase `profiles` table (owner-scoped RLS, auto-created at signup via
  trigger). See `supabase/migrations/`.
- **Backend**: the Node API server in `server/` is the primary runtime. `server/index.mjs`
  binds `0.0.0.0:$PORT` and serves both the API and the server-rendered client from one
  process; `server/app.mjs` holds the routes, `server/validators.mjs` the schemas,
  `server/auth.mjs` token verification, and `server/analysis.mjs` / `server/ai.mjs` the
  result generation. A Supabase Edge Function (`supabase/functions/avenor-api`)
  implements the same routes for edge hosting:

  | Route | Method | Purpose |
  | --- | --- | --- |
  | `/health` | GET | JSON health check (public) |
  | `/api/me` | GET | Session + profile (authenticated) |
  | `/api/company-brain/ask` | POST | Answer grounded in supplied context |
  | `/api/research` | POST | Structured analysis of supplied context |
  | `/api/financial/check-csv` | POST | Validate CSV, detect duplicate transactions |
  | `/api/email-drafts` | POST | Generate editable draft (never sends) |
  | `/api/agentgate/evaluate` | POST | Policy simulation: allow / review / block |

  All module routes verify the Supabase JWT from the `Authorization: Bearer` header.
  With `OPENAI_API_KEY` (optional `AI_MODEL`, `OPENAI_BASE_URL`) or `LOVABLE_API_KEY`
  set on the server, the configured model produces the result; without a key,
  deterministic server-side analyzers run and every response honestly labels its
  `provider`. Responses never claim a live web search, a sent email, or a confirmed
  financial loss.

- **Rendering**: the build emits `dist/server/server.js` plus hashed client assets, and
  page requests are rendered through that entry, so the HTML the browser receives is
  the markup React hydrates. Any browser-only value (for example the resolved API
  address) is resolved after mount rather than during render.

- **API client**: `src/lib/avenor-api.ts` — typed request/response validation, bounded
  timeouts, distinct error classes; defaults to the page origin because one server
  serves the client and the API (`VITE_AVENOR_API_URL` overrides that).

## Local development

```
bun install
bun run dev      # dev server
bun run test     # vitest suite
npm run test:api # Node API server tests (node --test)
bun run build    # production build (client + SSR bundles)
node server/index.mjs   # serve the built app and the API on 0.0.0.0:$PORT
```

Server configuration (never committed): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and
`OPENAI_API_KEY` or `LOVABLE_API_KEY` for real generation. Optional: `CORS_ORIGINS`,
`MAX_BODY_BYTES`, `STATIC_DIR`, `PORT`. The browser needs only the public
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Apply `supabase/migrations/` for the
`profiles` table.

## Security notes

- Only the anon key is in browser code; the service role key and AI key stay server-side.
- Company inputs are validated, size-bounded (500 KB), and never persisted.
- Database errors are never surfaced raw to the UI.

## Deployment (branch `appjet`)

Live at **https://v748dd1wps.dev.onappjet.com** — build
`build-1797058164640-76d976db`. The Alpine image builds the client and SSR bundles and
runs `node server/index.mjs` on `0.0.0.0:$PORT` as a non-root user, so one process serves
the API and the rendered app (no separate API host or CORS origin needed).

Verified live: `/health` returns JSON with `auth.configured` and `ai.configured` flags;
`/` and `/workspace?tool=…` render server-side; the workspace reports the API as
connected and deep links select their module.

Still required for full functionality:

1. **Authentication** — connect Supabase (Settings → Supabase) or set
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
   then apply `supabase/migrations/`. Until then the workspace shows its sign-in gate with
   the exact missing-variable message and module requests return 503 instead of fake data.
2. **Real AI generation** — set `OPENAI_API_KEY` (optional `AI_MODEL`, `OPENAI_BASE_URL`)
   or `LOVABLE_API_KEY`. Without a key the deterministic analyzers run and every response
   labels its `provider`, so results are never presented as model output.
