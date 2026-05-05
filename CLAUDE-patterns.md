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

## Pattern: Server-side env validator (`required()` / `optional()`)

**Context:** Any server-side code that reads `process.env` and would otherwise surface "undefined is not an object" deep in a vendor SDK when a key is missing.

**Decision:** Wrap reads through a tiny module that throws labelled errors instead. Cache the result so it runs once per process.

```ts
// apps/web/src/lib/env.ts
function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing required env var: ${name}. See .env.example.`);
  }
  return value;
}
function optional(name: string): string | undefined { /* … */ }

let cached: PlatformEnv | undefined;
export function getPlatformEnv(): PlatformEnv {
  if (cached !== undefined) return cached;
  cached = {
    clerk:    { publishableKey: required('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY'),
                secretKey:      required('CLERK_SECRET_KEY') },
    supabase: { url:            required('NEXT_PUBLIC_SUPABASE_URL'),
                anonKey:        required('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
                serviceRoleKey: optional('SUPABASE_SERVICE_ROLE_KEY') },
  };
  return cached;
}
```

**Rationale:** missing-key errors land at first request with a clear message + a pointer to `.env.example`, instead of a stack trace from inside the vendor SDK. Grouping by service keeps the validator self-documenting against the env-vars table in [README.md → Required accounts](../../README.md#required-accounts-and-environment).

**Example in repo:** [apps/web/src/lib/env.ts](apps/web/src/lib/env.ts).

**Anti-pattern:** sprinkling `process.env.X ?? throw new Error(...)` checks at call sites. Duplicated, easy to miss, no central audit.

---

## Pattern: Provider-agnostic LLM dispatch via Vercel AI SDK

**Context:** Any code path that calls an LLM. Per [ADR-0002](docs/adr/0002-stack-selection.md), agent code may depend only on Vercel AI SDK abstractions, never on `openai` / `@google/generative-ai` SDKs directly.

**Decision:** Pick the provider via a `pickModel()` helper that returns a `LanguageModel` from `ai`. All call sites accept `LanguageModel`, never a vendor-specific type. Swap = env var change, not a code change.

```ts
import { google }    from '@ai-sdk/google';
import { openai }    from '@ai-sdk/openai';
import { type LanguageModel, streamText } from 'ai';

function pickModel():
  | { model: LanguageModel; providerName: string }
  | { model: null; missingHint: string } {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return { model: google('gemini-flash-lite-latest'), providerName: 'google' };
  }
  if (process.env.OPENAI_API_KEY) {
    return { model: openai('gpt-4o-mini'), providerName: 'openai' };
  }
  return { model: null, missingHint: 'Set GOOGLE_… or OPENAI_API_KEY in .env.local.' };
}

const result = streamText({ model: picked.model, system, prompt, maxOutputTokens: 800 });
```

**Rationale:** zero-config provider swap; honors ADR-0002's provider-agnosticism; the `x-app-forge-llm-provider` response header makes the actual provider visible in DevTools for debugging.

**Example in repo:** [apps/web/src/app/api/chat/route.ts](apps/web/src/app/api/chat/route.ts).

**Anti-pattern:** `import OpenAI from 'openai'` anywhere in agent code. Defeats the env-var swap and drags vendor types into the type system. Proposed enforcement: ESLint `no-restricted-imports` rule (separate ADR if/when added).

---

<!-- Add new patterns as the codebase grows. Delete outdated ones. -->
<!-- This file complements CLAUDE.md — CLAUDE.md names the conventions,
     this file shows them with examples. -->
