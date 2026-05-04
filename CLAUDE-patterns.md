# Patterns — lovable-clone

Reusable patterns this codebase has adopted. When a pattern is used twice, it's worth noting here so future code follows it the third time.

## Pattern: Tenant-scoped tables — RLS + `current_tenant_id()`

**Context:** Any new platform table that holds per-tenant data (users, apps, runs, actions, connectors, usage_daily, …).

**Decision:** Every migration that introduces a tenant-scoped table follows this template:

```sql
create table public.<table_name> (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.users(tenant_id) on delete cascade,
  -- … domain columns …
  created_at timestamptz not null default now()
);

create index <table_name>_tenant_id_idx on public.<table_name>(tenant_id);

alter table public.<table_name> enable row level security;

create policy <table_name>_tenant_isolation on public.<table_name>
  for all to authenticated
  using      (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());
```

Tenant identity is read from the Clerk JWT via the `public.current_tenant_id()` helper (defined once, in the migration that creates `users`). Helpers must be `language sql stable` so the planner inlines them.

**Rationale:** Locks in a single tenant-isolation pattern. Reviewers can spot deviations at a glance; the cross-tenant probe test (post-MVP) only has to assert one invariant per table. Default-deny + helper-function-only policies are the combo the ADR ratifies.

**Example in repo:** [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql) ships the `users` and `apps` tables under this pattern (the helper function and policy bodies are added in M2.3 alongside the second migration, which is when the helper is first re-used and the pattern actually becomes a pattern).

**Anti-pattern:** RLS policies that inline a literal `auth.jwt()->>'tenant_id'` subquery in every table. Duplicated, expensive (no inlining), and rotation-hostile.

**See also:** [docs/adr/0001-supabase-multitenancy.md](docs/adr/0001-supabase-multitenancy.md).

---

<!-- Add new patterns as the codebase grows. Delete outdated ones. -->
<!-- This file complements CLAUDE.md — CLAUDE.md names the conventions,
     this file shows them with examples. -->
