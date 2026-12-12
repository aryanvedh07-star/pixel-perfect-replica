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
- **Backend**: one Supabase Edge Function (`supabase/functions/avenor-api`) serving:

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
  AI generation uses the Lovable AI gateway via the server-only `LOVABLE_API_KEY`
  secret; if no key is configured, deterministic server-side analyzers run and every
  response honestly labels its `provider` (`gateway` or `local`).

- **API client**: `src/lib/avenor-api.ts` — typed request/response validation, bounded
  timeouts, distinct error classes; points at the deployed function URL.

## Local development

```
bun install
bun run dev      # dev server
bun run test     # vitest suite
bun run build    # production build
```

## Security notes

- Only the anon key is in browser code; the service role key and AI key stay server-side.
- Company inputs are validated, size-bounded (500 KB), and never persisted.
- Database errors are never surfaced raw to the UI.
