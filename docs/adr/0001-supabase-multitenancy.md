# ADR-0001: Supabase multitenancy via shared Postgres + RLS + `current_tenant_id()`

## Status

Accepted — 2026-05-04.

Supersedes the placeholder slot tentatively reserved for "stack selection" in [.claude/memory-bank/main/specs/milestone-0-foundations.md](../../.claude/memory-bank/main/specs/milestone-0-foundations.md). Stack selection moves to ADR-0002.

## Context

The platform Postgres holds tenant-scoped data: `users`, `apps`, `runs`, `actions`, `connectors`, `usage_daily` (see [README.md → Data model](../../README.md#data-model-sketch)). Every row in every table belongs to exactly one tenant, and the threat model ([README.md → Threat model](../../README.md#threat-model-summary)) calls cross-tenant data leaks the third-highest-risk surface — naming SupaPwn-class regressions specifically.

Three multitenancy patterns were on the table:

1. **Shared database, shared schema, RLS-isolated** — one `public` schema; every table carries `tenant_id`; RLS policies gate by `current_tenant_id()`.
2. **Shared database, schema-per-tenant** — one Postgres instance; one schema per tenant (`tenant_<uuid>.users`, …); access scoped via `search_path`.
3. **Database-per-tenant** — one Postgres database (or one Supabase project) per tenant.

The first migration ([supabase/migrations/0001_init.sql](../../supabase/migrations/0001_init.sql)) ships with `tenant_id` columns, default-deny RLS, and an FK chain through `users.tenant_id` — committing the project to pattern #1. This ADR ratifies that choice and locks in the helper-function pattern that the database-expert review (2026-05-04) recommended.

## Decision

**Pattern #1 (shared schema, RLS-isolated).** Concretely:

1. Every tenant-scoped table carries a `tenant_id uuid not null` column.
2. Every such table has `enable row level security` and **default-deny** (zero policies = no access for `anon` or `authenticated` roles; service role bypasses RLS for back-office writes via the Clerk webhook + agent worker).
3. Tenant identity is derived from the Clerk JWT, not from session state or query parameters. A SECURITY DEFINER helper function reads the claim:

   ```sql
   create function public.current_tenant_id()
     returns uuid
     language sql
     stable
     as $$ select (auth.jwt() ->> 'tenant_id')::uuid $$;
   ```

   `stable` (not `volatile`) so the planner can inline it; otherwise every row re-parses the JWT.

4. Every RLS policy on a tenant-scoped table is a one-liner referencing the helper, never a literal subquery:

   ```sql
   create policy <table>_tenant_isolation on public.<table>
     for all to authenticated
     using      (tenant_id = public.current_tenant_id())
     with check (tenant_id = public.current_tenant_id());
   ```

5. New migrations that introduce tenant-scoped tables are **rejected at review** if they enable RLS without adding the canonical policy (or a deliberate, ADR-justified deviation).

6. A cross-tenant probe test in CI iterates every public table, attempts to read another tenant's row as the wrong user, and asserts zero rows. Probe lands post-MVP per [.claude/memory-bank/main/specs/mvp.md](../../.claude/memory-bank/main/specs/mvp.md) non-goals — but the policies themselves ship from M2 onward.

## Alternatives considered

### Pattern #2 — schema-per-tenant

- **Pro:** strongest application-level isolation; an accidental missing `tenant_id` filter blows up loudly instead of silently leaking.
- **Pro:** "drop schema cascade" is the cleanest tenant-deletion story.
- **Con:** schema migrations must be applied N times (once per tenant). At MVP scale of 5 testers it's trivial; at 5000 tenants it's a maintenance window.
- **Con:** `pg_dump`-per-tenant is non-trivial. Support tickets that ask "what data do you have on me" become custom queries against `pg_namespace`.
- **Con:** Postgres has soft caps on schema count (~10k before catalog bloat hurts), giving the model a ceiling we don't want to hit later.
- **Verdict:** rejected. The "isolation by structure" argument is real, but it bakes operational complexity in from day one for a benefit that RLS + a CI probe test recovers.

### Pattern #3 — database-per-tenant (Supabase project per tenant)

- **Pro:** absolute isolation; tenant data crosses no shared bytes.
- **Pro:** per-tenant blast radius; one tenant's noisy migration can't hurt others.
- **Con:** Supabase project provisioning takes 30–60s and costs $25/mo at the cheapest tier — economically dead for the free-tier user the README targets ([README.md:19](../../README.md#L19)).
- **Con:** every cross-tenant analytic query (admin dashboards, billing rollups) becomes N round-trips.
- **Verdict:** rejected. This is the right architecture for _generated apps_ (each gets its own Supabase project per [README.md:160](../../README.md#L160)) — but applying it to _platform_ data is overkill.

## Consequences

### Positive

- One migration applies once, to one schema. M2 → M7 migrations stay simple.
- `pg_dump` of the platform DB is one file; restore is one command.
- Cross-tenant analytics (usage rollups, billing reports) are plain SQL with `tenant_id` GROUP BY — no fan-out.
- The `current_tenant_id()` helper is the _only_ place tenant identity is decoded; rotating the JWT claim name (or moving to a different auth provider) is a one-function change.
- The helper-function pattern means the cross-tenant probe test only has to assert one invariant per table ("RLS policy uses `current_tenant_id()`"), instead of inspecting bespoke per-table SQL.

### Negative — and the mitigations

- **The whole isolation guarantee rests on RLS being correct.** A single missing policy or accidentally-permissive policy is a SupaPwn-class leak.
  - _Mitigation 1:_ default-deny means a forgotten policy fails closed (zero rows visible) — a noisy bug that the dashboard surfaces immediately, not a silent leak.
  - _Mitigation 2:_ cross-tenant probe test in CI (post-MVP, but on the roadmap and named in the migration template).
  - _Mitigation 3:_ migration template from M2.3 onward includes a policy block by default; reviewer flags any new tenant-scoped table without one.

- **Service role bypasses RLS.** Any code path running with `SUPABASE_SERVICE_ROLE_KEY` can read/write any tenant.
  - _Mitigation:_ service role is used in two places only — the Clerk webhook (`apps/web/src/app/api/webhooks/clerk`) and the agent worker (`apps/agent`). Both are server-only, both are typed to accept a `tenant_id` and refuse to operate without one (enforced in the persistence wrapper, not RLS).

- **JWT claim contract Clerk → Supabase.** The `tenant_id` claim must be present in every JWT. Misconfigured Clerk template = 100% of authenticated reads return zero rows.
  - _Mitigation:_ Clerk JWT template is checked into `infra/clerk/jwt-template.json` (lands with M2.4); a smoke test in CI signs a fixture JWT and asserts the claim appears.

- **Future migration to schema-per-tenant or DB-per-tenant is a non-trivial backfill.** If the product grows into a regulated industry where shared-schema is unacceptable, every existing tenant's rows have to be physically moved.
  - _Acknowledged._ This is the bet we're taking. The README's target audience (non-developer creators making personal tools) is the opposite of the regulated-industry case. If app-forge ever lands an enterprise tier, an "enterprise tenants live in their own DB" carve-out is straightforward without changing the shared-tier model.

### Operational

- Adding a tenant-scoped table = three SQL statements: `create table … (tenant_id uuid not null …)`, `alter table … enable row level security`, `create policy … using (tenant_id = public.current_tenant_id())`.
- Adding a _non-tenant-scoped_ table (e.g. a `system_health` rollup) requires explicit reviewer call-out: must justify why no `tenant_id` is appropriate.

## References

- [supabase/migrations/0001_init.sql](../../supabase/migrations/0001_init.sql) — first migration, ships the FK chain and default-deny RLS.
- Database-expert agent review, 2026-05-04 (in-conversation; the four-finding pass that recommended this helper-function pattern).
- [CLAUDE-patterns.md → Tenant-scoped tables](../../CLAUDE-patterns.md#tenant-scoped-tables-rls--current_tenant_id) — code template every new migration follows.
- [README.md → Threat model item 3](../../README.md#threat-model-summary) — cross-tenant data leak surface this ADR addresses.
- [.claude/memory-bank/main/specs/mvp.md](../../.claude/memory-bank/main/specs/mvp.md) — MVP non-goals (probe test deferred) and constraints (RLS itself non-negotiable).
