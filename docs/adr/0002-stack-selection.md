# ADR-0002: Platform stack selection

## Status

Accepted — 2026-05-04.

Captures the stack already declared in [README.md → Tech stack](../../README.md#tech-stack) and the decisions locked in [.claude/memory-bank/main/specs/milestone-0-foundations.md → Resolved decisions](../../.claude/memory-bank/main/specs/milestone-0-foundations.md#resolved-decisions-2026-04-30). This ADR exists to satisfy the [CLAUDE.md](../../CLAUDE.md) non-negotiable: _"Never introduce new runtime dependencies without an ADR in `/docs/adr/`"_ — without it, the `react`, `@supabase/ssr`, and `@supabase/supabase-js` adds in commits `c494214` and `ef427f6` would be policy violations.

## Context

We're building app-forge — a platform that takes a natural-language prompt and ships a deployed React+Supabase application. The platform itself is a Next.js + Supabase app; the _generated apps_ it produces are themselves Vite + React + Supabase. The platform stack must be chosen once, locked, and never drift mid-milestone (see [README.md threat-model bullet on stack churn](../../README.md#risks)).

The README's roadmap commits the next ~6–10 weeks of build to this stack. Picking it wrong is expensive. Picking it indecisively is more expensive — every new runtime dep needs an ADR; without a parent stack ADR every dep ADR is litigating the same five questions from scratch.

This ADR is the single, durable answer to those five questions.

## Decision

The platform stack:

| Layer                  | Choice                                                | Pinned at                                                                                      |
| ---------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Runtime                | Node                                                  | ≥ 20.11                                                                                        |
| Language               | TypeScript                                            | 5.6, strict (`verbatimModuleSyntax`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) |
| Package manager        | pnpm                                                  | 9 (workspaces)                                                                                 |
| Platform UI            | Next.js                                               | 15 (App Router)                                                                                |
| UI runtime             | React                                                 | 18                                                                                             |
| Auth                   | Clerk (`@clerk/nextjs`)                               | 7.x (bumped from 5.7.6 → 7.3.0 on 2026-05-04 to fix Next 15 sync-dynamic-apis warnings; 5.x is a dead branch) |
| DB / backend           | Supabase (Postgres 15, Storage, Edge Functions)       | Postgres 15                                                                                    |
| Supabase client (SSR)  | `@supabase/ssr`                                       | 0.5.x                                                                                          |
| Supabase client (core) | `@supabase/supabase-js`                               | 2.45.x                                                                                         |
| Agent runtime          | LangGraph                                             | latest at M5 install                                                                           |
| LLM SDK                | Vercel AI SDK                                         | latest at M5 install                                                                           |
| LLM provider           | OpenAI (default; provider-agnostic via Vercel AI SDK) | per-model                                                                                      |
| OAuth / sync           | Nango                                                 | latest at M7 install                                                                           |
| Deploy target          | Vercel Deploy API (per-app projects)                  | latest at M3.6                                                                                 |
| UI kit (in scaffolds)  | Tailwind + shadcn/ui                                  | latest at M4                                                                                   |
| Tests                  | Vitest (unit/integration) · Playwright (e2e, M8)      | 2.1 / TBD                                                                                      |
| Lint / format          | ESLint 9 (flat config) + Prettier 3                   | 9 / 3                                                                                          |
| CI                     | GitHub Actions                                        | n/a                                                                                            |

The five questions this ADR closes:

1. **Auth: Clerk, not Supabase Auth.** Keeps platform auth and per-app DB auth in different blast radii. Clerk also gives us pre-built sign-in/sign-up UI we don't have to design and a webhook → `users` mirror that's well-trodden.
2. **OAuth (M7): Nango, not hand-rolled.** Nango bundles refresh-token handling, retries, and per-provider quirks; reinventing that for Slack + Drive + (eventually) more is a multi-week sink with no platform value.
3. **Agent runtime: LangGraph, not raw Vercel AI SDK chains.** LangGraph gives us the explicit `verify → fix` cycle node and budget hooks that hand-rolling would miss. Pairs with the Vercel AI SDK for streaming, not against it.
4. **Deploy target (M3.6): Vercel Deploy API, not `vercel deploy` shell-out.** Programmatic per-app project creation is the supported surface; CLI shell-out doesn't scale and complicates sandbox boundaries.
5. **LLM provider: OpenAI day-one, via Vercel AI SDK.** Provider-agnosticism is a constraint on agent code (no `import OpenAI from 'openai'` — only the AI SDK's abstractions). Provider swap is then a per-environment env var, not a code change.

## Alternatives considered

### Auth — Supabase Auth instead of Clerk

- Pro: one provider for platform auth + generated-app DB. Cheaper (Supabase is one bill).
- Con: couples blast radii. A Supabase auth incident knocks out _both_ the platform sign-in _and_ the generated-apps' user logins.
- Con: less polish on hosted UI; we'd burn time building flows Clerk gives us free.
- **Verdict: rejected.** The blast-radius separation is worth the second bill.

### Auth — NextAuth / Auth.js

- Pro: open-source; no vendor.
- Con: every flow (passkey, magic link, social) is bring-your-own provider config. Ops burden.
- Con: no first-class webhook → DB mirror like Clerk's; M2.4 would be more code.
- **Verdict: rejected.** OSS isn't free when "free" means engineering hours.

### Agent — raw Vercel AI SDK chains, no LangGraph

- Pro: one fewer dep; the AI SDK alone covers streaming + tool calls.
- Con: no graph / no typed state machine. The plan→generate→run→verify→fix cycle would be hand-rolled control flow with implicit state. Budget cap enforcement would be sprinkled across nodes instead of expressed as edge guards.
- **Verdict: rejected.** LangGraph's structural abstractions are exactly what the bounded-loop guarantee needs. The cost is one dep.

### Agent — LangChain instead of LangGraph

- Pro: more chains / utilities ready-made; broader community.
- Con: agentic control flow in LangChain is the part LangGraph was extracted to do better. The README's bounded-loop guarantee is easier to express as a graph than as a chain.
- **Verdict: rejected.** Use the focused tool, not the kitchen sink.

### LLM — Anthropic (Claude) day-one default

- Pro: state-of-the-art reasoning; arguably better at structured-output adherence (which the action-runner needs).
- Con: pricing variance vs OpenAI is non-trivial when token usage is a variable cost per user run.
- **Verdict: deferred.** Vercel AI SDK keeps the swap one env-var away. M5 will benchmark both against the demo prompt set; if Claude wins on success rate / cost ratio, a separate ADR supersedes this one's LLM line.

### Deploy — Render / Fly.io / Cloudflare Pages instead of Vercel

- Pro (Cloudflare): per-app deploys are fast; pricing model is generous.
- Con: programmatic per-project creation surfaces are less mature than Vercel's; Deploy API → "create new project from upload" is well-trodden on Vercel.
- Con: the platform itself runs on Vercel; using a different host for generated apps adds an N+1 ops surface for an MVP.
- **Verdict: rejected.** Same provider for platform + generated apps (different _teams_ per ADR-0001 mitigation), one set of token-rotation runbooks.

## Consequences

### Positive

- Every later dep ADR can short-circuit to "see ADR-0002 — that stack is locked."
- Version-pinning is per this ADR; bumps go through the `dependency-upgrade` skill, never mid-phase.
- Provider-swap (LLM) is a one-flag operation; auth-swap (Clerk → something else) is more painful, which is correct: auth is sticky.

### Negative — and the mitigations

- **One-vendor concentration risk.** Vercel hosts the platform and the generated apps. Clerk owns auth. Supabase owns the DB.
  - _Mitigation:_ per-app deploys live in a separate Vercel team from the platform (per [ADR-0001 → Mitigation re service role](./0001-supabase-multitenancy.md)). Clerk's lock-in is real and accepted; auth is sticky regardless of provider.

- **Stack churn during a 6–10 week build.** Next 15, Clerk SDK, LangGraph, AI SDK all on weekly cadences.
  - _Mitigation:_ version-pin in `package.json`, bump only between phases via `dependency-upgrade`, freeze any dep with > 1 breaking change/week into a single dedicated bump phase.

- **`@supabase/ssr` is on a 0.x major.** Pre-1.0 means breaking changes between minors are allowed.
  - _Mitigation:_ pin to a specific minor; bump consciously. The IDE deprecation hint flagged on `createServerClient`'s callback signature (2026-05-04) is exactly this — `getAll/setAll` is the new shape; track migration in a follow-up before any further `apps/web/src/lib/supabase/` work.

- **Provider-agnostic LLM constraint is a code-review burden.** `import OpenAI from 'openai'` will sneak in if reviewers don't catch it.
  - _Mitigation:_ track an ESLint `no-restricted-imports` rule banning provider SDKs in agent code (separate ADR if/when added).

### Operational

- Adding a new runtime dep: file a one-paragraph addendum to _this_ ADR (or a new ADR superseding the relevant table row) before the install. Don't repeat the alternative analysis if this ADR already covers the layer.
- Bumping a major: `dependency-upgrade` skill produces the changelog summary; the ADR's pinned version updates as a one-line edit in the table.
- Removing a layer (e.g. dropping LangGraph for raw AI SDK chains): a new ADR superseding ADR-0002, not an in-place edit.

## References

- [README.md → Tech stack](../../README.md#tech-stack) — the stack declaration this ADR ratifies.
- [.claude/memory-bank/main/specs/milestone-0-foundations.md](../../.claude/memory-bank/main/specs/milestone-0-foundations.md) — the spec where the user's resolved decisions for these five questions live.
- [.claude/memory-bank/main/specs/mvp.md](../../.claude/memory-bank/main/specs/mvp.md) — provider-agnosticism as a constraint on agent code.
- [docs/adr/0001-supabase-multitenancy.md](./0001-supabase-multitenancy.md) — closes the multitenancy question this ADR's "Supabase" line otherwise leaves open.
