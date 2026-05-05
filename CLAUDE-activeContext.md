# Active context — lovable-clone

Living notebook for what's in progress RIGHT NOW. Update whenever you start, switch, or finish a work thread. Claude reads this on session start to understand where to pick up.

## Current focus

M1 (platform shell + Clerk auth + protected dashboard) complete; M2.2 (first migration: `users` + `apps` + default-deny RLS) committed at `supabase/migrations/0001_init.sql`. A demo stub agent at `apps/web/src/app/api/chat/route.ts` calls an LLM via Vercel AI SDK (Google or OpenAI auto-detected) and streams a planning-style response into the dashboard via `<RunStream>` — **not** the real LangGraph agent. Tailwind landing page + dashboard preview shipped. Preparing M2.3 (RLS policies + `current_tenant_id()` helper + runs/actions migration).

## In-flight changes

- [ ] `main` — uncommitted: Tailwind retheme of landing/dashboard/shell (page.tsx, layout.tsx, dashboard/page.tsx, AppShell/Sidebar/Topbar), the `/api/chat` stub route, `<RunStream>` 7-stage progress UI, `<PromptComposer>`, `<Logo>`, sign-in/up logo top-left. Also `@ai-sdk/{openai,google}` + `ai` deps added to `apps/web/package.json`; Clerk bumped 5.7 → 7.x. `apps/web/middleware.ts` was moved from workspace root → `apps/web/src/middleware.ts` (Next accepts both).
- [ ] CLAUDE.md — project-specific content moved **outside** the BEGIN/END boilerplate markers so future `setup.sh` re-runs are non-destructive.

## Questions open

- **Folder convention:** `supabase/` lives at repo root vs spec's `infra/supabase/`. Reviewer-H5 flagged. Either move (Supabase CLI workdir testing required) or update spec to root convention.
- **ADR-0004 sandbox choice** for M3 `run_shell`: E2B / Modal / container — 3-day timebox, blocking M3.
- **Per-app Vercel team + token** distinct from platform Vercel team (security-auditor flagged). Needs to be set up before M3.6.
- **Clerk webhook secret + JWT template** for `tenant_id` claim — required for M2.4 `users` mirror.

## Recently finished

- `018ba6a` — feat(web): protect /dashboard + sign-in/up routes + AppShell — task M1.4
- `706d4de` — feat(web): Clerk provider + middleware + env validator — task M1.3
- `095aa78` — chore(lint): ESLint flat-config JSX/React/Next rules — task M1.1
- `d8a6251` — chore(format): prettier sweep + sweep-up untracked ADR scaffolding (step 21)
- `fb43ad3` — fix(web,docs): apply review High items live (steps 18-20) — ADR-0002 stack selection + readOnly default flip
- `ef427f6` — test(web): supabase server client + 8-case test suite — task 15
- `c494214` — feat(web): TodayBadge component + 5-case locale tests — task 14
- `0ad95f6` — docs(adr): ADR-0001 supabase multitenancy — task 16
- `b370f41` — feat(db): supabase config + initial migration — task 2 (M2.2)
- `d98b575` — chore: bootstrap app-forge monorepo

## Next up

1. **M2.3** — second migration: `runs` + `actions` tables (FK to `apps`, RLS) + ship `current_tenant_id()` helper + canonical apps policy. This is when the multitenancy pattern actually becomes a pattern.
2. **Commit the in-flight Tailwind retheme + stub agent** before M2.3 starts so the working tree is clean.
3. **Reviewer-H1/H2 follow-up** — fix the dishonest tests in `lib/supabase/server.test.ts` with `vi.mock('@supabase/ssr')` capturing the adapter handles.
4. **ADR-0004 sandbox decision** — unblocks M3.
5. **Move `supabase/` → `infra/supabase/`** *or* update spec/README to drop the `infra/` reference (one-line README edit + folder-structure section).
6. **`@supabase/ssr` deprecation migration** — `createServerClient` callback API is moving from `get/set/remove` → `getAll/setAll`. IDE flagged on 2026-05-04.

---

<!-- This file is managed by you, not auto-generated. Update it as your work evolves. -->
<!-- Companion files:
     CLAUDE-patterns.md — reusable patterns from this codebase
     CLAUDE-decisions.md — architectural decisions made (ADR-lite)
     CLAUDE-troubleshooting.md — weird bugs and their fixes
-->
