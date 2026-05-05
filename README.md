# app-forge

> Turn a sentence into a deployed app. Browser-only. No code required.

 **app-forge** is a platform that takes a natural-language prompt — _"a dashboard charting last month's sales from this CSV"_, _"a Q&A bot over my Slack workspace"_ — and ships a real, deployed **React + Supabase** application with its own URL, OAuth connectors, and a live preview. End-to-end, in the browser.

It's a Lovable-style builder, rebuilt around three ideas the current generation of AI app-builders gets wrong.
<img width="1919" height="924" alt="Screenshot 2026-05-04 171723" src="https://github.com/user-attachments/assets/b3ef9db0-871b-432c-93a2-56b1d9679e6f" />
<img width="1919" height="773" alt="Screenshot 2026-05-04 184251" src="https://github.com/user-attachments/assets/a913b8a0-ad46-4d8b-a25b-5183a706f516" />



---

## The idea

Most AI code generators give you a wall of free-form code and hope it runs. app-forge takes a different bet:

1. **Structured actions, not freeform code.** Every step the agent takes is a typed action — `write_file`, `run_shell`, `deploy` — routed through a single Action Runner. Auditable. Replayable. Inspired by Bolt.
2. **A bounded agent loop, not unbounded autonomy.** A LangGraph state machine drives `plan → generate-actions → run → verify → fix`, with **hard iteration caps and per-user daily token budgets**. When the verifier can't fix it, the user is asked. Inspired by Replit Agent.
3. **Security by default.** Every generated app ships with **default-deny RLS** and a cross-tenant probe test in CI. No SupaPwn-class credential leaks. This is a non-negotiable, not a feature.

Target audience: non-developer creators who want to ship a working tool today, not learn a framework.

---

## MVP slice

The smallest end-to-end demo we will ship first — every other feature in this README is _post-MVP_:

1. User signs in to `apps/web` (Clerk).
2. User submits a single prompt in a minimal builder UI.
3. `apps/agent` runs **one** plan→generate→run pass (no fix loop yet).
4. Action Runner clones the `react-supabase` scaffold and applies a small number of `write_file` actions.
5. Action Runner deploys the result to a per-app Vercel preview URL.
6. URL appears on the user's dashboard.

**Explicitly out of MVP:** verify/fix loop, Slack/Drive connectors, multi-template selector, app forking, custom domains, RLS probe in CI (the platform RLS itself is in; the probe test follows in milestone 2).

Success criterion for MVP: a non-developer can go from prompt to live URL in under five minutes for a hello-world-class app.

---

## Features

### For the user

- **Builder chat** — describe the app, iterate by chatting, watch the agent work in real time _(planned)_
- **Dashboard** — every app you've made, in one place: open, share, fork, iterate _(planned)_
- **Auth via Clerk** — email + password, Google, GitHub _(planned)_
- **OAuth connectors** — connect Slack and Google Drive once, reuse across every app you build _(planned)_
- **Per-app live URL** — each generated app gets its own Vercel project and shareable URL _(planned)_
- **App templates** — data analysis, Q&A bots, summarization, notification flows, custom _(planned)_

### Under the hood

- **LangGraph agent loop** with `plan → generate-actions → run → verify → fix` stages _(planned)_
- **Action Runner** with a typed action vocabulary: `write_file | delete_file | read_file | run_shell | deploy` _(types stubbed)_
- **Nango-backed connectors** for OAuth + sync — one integration, many generated apps _(planned)_
- **Scaffold templates** the agent clones into each new app (MVP: Vite + React + Tailwind + shadcn/ui + Supabase) _(planned)_
- **Default-deny RLS** + cross-tenant probe test required to pass CI on every platform table _(policy locked, code pending)_
- **Budgeted runs** — iteration caps + daily per-user token caps; no runaway loops _(policy locked, code pending)_
- **Per-app Vercel deploys** via the Vercel Deploy API _(planned)_
- **CI gate** — lint + format-check + typecheck + test on every PR _(shipped)_

> Status legend: _shipped_ = working today · _types stubbed_ = TypeScript shapes exist but no executor · _planned_ = designed, not yet started · _policy locked_ = decided in CLAUDE.md, code pending.

---

## Architecture

### Monorepo layout

```
apps/
  web/         Next.js 15 App Router — Clerk auth, dashboard, builder chat
  agent/       LangGraph worker — plan/generate/run/verify/fix loop
packages/
  action-runner/   Typed action vocabulary + executor
  connectors/      Nango client + per-connector schemas (slack, google_drive)
  scaffolds/       Template apps the agent clones (MVP: react-supabase)
infra/         Supabase migrations, Vercel deploy config, Nango config (planned)
docs/adr/      Architecture decision records (planned)
```

Workspace package names are `@app-forge/*` and use `workspace:*` for cross-package deps.

### Full folder structure

Reflects current state through milestone 1 (platform shell + Clerk auth) and milestone 2.2 (first migration). Status tags: ✓ shipped · ◐ partial · ◇ planned.

```
lovable-clone/
├── apps/
│   ├── web/                                    # ✓ Next.js 15 platform UI
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── api/chat/route.ts           # ◐ early prompt-stream handler
│   │   │   │   ├── dashboard/
│   │   │   │   │   ├── layout.tsx              # AppShell wrapper for protected routes
│   │   │   │   │   └── page.tsx                # ◐ dashboard placeholder + ?prompt= preview
│   │   │   │   ├── sign-in/[[...sign-in]]/page.tsx   # Clerk catch-all
│   │   │   │   ├── sign-up/[[...sign-up]]/page.tsx   # Clerk catch-all
│   │   │   │   ├── globals.css                 # Tailwind directives
│   │   │   │   ├── layout.tsx                  # ClerkProvider + html/body
│   │   │   │   └── page.tsx                    # public landing
│   │   │   ├── components/
│   │   │   │   ├── logo.tsx
│   │   │   │   ├── prompt-composer.tsx         # ◐ MVP builder input
│   │   │   │   ├── run-stream.tsx              # ◐ SSE consumer skeleton
│   │   │   │   ├── shell/{AppShell,Sidebar,Topbar}.tsx   # authed-route shell
│   │   │   │   ├── today-badge.tsx             # demo component (locale-aware)
│   │   │   │   └── today-badge.test.ts         # 5-case Vitest suite
│   │   │   ├── lib/
│   │   │   │   ├── env.ts                      # required-var validator
│   │   │   │   └── supabase/
│   │   │   │       ├── server.ts               # @supabase/ssr wrapper
│   │   │   │       └── server.test.ts          # 8-case Vitest suite
│   │   │   └── middleware.ts                   # clerkMiddleware + protected-route matcher
│   │   ├── next.config.mjs
│   │   ├── next-env.d.ts                       # Next-generated; ESLint-ignored
│   │   ├── postcss.config.mjs                  # Tailwind pipeline
│   │   ├── tailwind.config.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── agent/                                  # ◇ LangGraph worker (M5)
│       ├── src/index.ts                        # placeholder constant
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   ├── action-runner/                          # ◇ Typed actions + executor (M3)
│   │   ├── src/index.ts                        # type-stub only
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── connectors/                             # ◇ Nango wrapper, Slack/Drive (M7)
│   │   ├── src/index.ts                        # type-stub only
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── scaffolds/                              # ◇ react-supabase template (M4)
│       ├── src/index.ts                        # type-stub only
│       ├── package.json
│       └── tsconfig.json
├── supabase/                                   # ✓ Supabase CLI project
│   ├── config.toml                             # local dev ports + Supabase Auth disabled
│   └── migrations/
│       ├── 0001_init.sql                       # users + apps + default-deny RLS
│       └── 0001_init.down.sql                  # reverse-order drop
├── docs/
│   └── adr/                                    # ✓ Architecture decision records
│       ├── README.md                           # ADR index + how-to
│       ├── template.md                         # Nygard short-form template
│       ├── 0001-supabase-multitenancy.md       # Accepted 2026-05-04
│       └── 0002-stack-selection.md             # Accepted 2026-05-04
├── .github/
│   └── workflows/ci.yml                        # lint · format-check · typecheck · test
├── .claude/                                    # Claude Code config (boilerplate-managed)
│   ├── agents/                                 # 5 always-on + 3 stack-gated subagents
│   ├── hooks/                                  # file-guard, pre-write-lint, post-write-test, …
│   ├── skills/                                 # 13 slash-command skills (/pr, /debug, …)
│   ├── logs/                                   # session-YYYYMMDD.log files
│   ├── memory-bank/main/                       # branch-scoped specs/, tasks/, sessions.md
│   └── settings.json                           # hook wiring
├── CLAUDE.md                                   # Project instructions for Claude
├── CLAUDE-activeContext.md                     # Memory bank: in-flight work
├── CLAUDE-decisions.md                         # Memory bank: ADR-lite log
├── CLAUDE-patterns.md                          # Memory bank: reusable patterns
├── CLAUDE-troubleshooting.md                   # Memory bank: weird bugs + fixes
├── README.md                                   # You are here
├── package.json                                # Root scripts: preflight, lint, test, …
├── pnpm-lock.yaml                              # committed (reproducible installs)
├── pnpm-workspace.yaml                         # apps/*, packages/* globs
├── tsconfig.base.json                          # Strict TS, inherited by all workspaces
├── eslint.config.mjs                           # ESLint 9 flat config + per-workspace JSX block
├── vitest.config.ts                            # Root test runner (node env)
├── .prettierrc / .prettierignore
├── .editorconfig
└── .gitignore                                  # ignores .env*, .claude/logs, .claude/memory-bank, …
```

**Notable divergences from the planning artifacts** (worth knowing if you read [`.claude/memory-bank/main/specs/`](.claude/memory-bank/main/specs/)):

- `supabase/` lives at repo root, not `infra/supabase/` — convention drift from M2 spec; tracked for resolution.
- `apps/web/middleware.ts` lives under `src/` — Next.js accepts both placements; current location is valid.
- Tailwind + PostCSS landed in `apps/web/` ahead of the milestone they were nominally scheduled for; addendum needed in [ADR-0002](docs/adr/0002-stack-selection.md).

### How a prompt becomes an app

```mermaid
flowchart LR
    U[User in apps/web] -->|prompt| A[apps/agent: LangGraph loop]
    A --> P[plan]
    P --> G[generate actions]
    G --> R[Action Runner<br/>write_file · run_shell · deploy]
    R --> V[verify<br/>tests + security checks]
    V -->|fail| F[fix]
    F --> G
    V -->|cap exceeded| U
    V -->|pass| D[Vercel Deploy API]
    D --> APP[Per-app Vercel project<br/>+ Supabase + Nango connectors]
    APP -->|live URL| U
```

1. User signs in (Clerk) and submits a prompt in the builder chat.
2. `apps/web` enqueues a run for `apps/agent`.
3. The LangGraph loop **plans** the app, **generates** structured actions, and **runs** them through `packages/action-runner` — cloning a template from `packages/scaffolds`, writing files, executing shell.
4. The **verify** stage runs tests + security checks (RLS probe included). On failure, the **fix** stage iterates — under a hard cap.
5. The `deploy` action ships the app to its own Vercel project via the Deploy API.
6. The generated app talks to Supabase and to user-authorized services (Slack, Drive) through `packages/connectors` / Nango.
7. The live URL lands back on the dashboard.

**Generated apps run outside this repo.** Their code, secrets, and Supabase/Vercel envs are isolated from the platform.

### Data model (sketch)

The platform Postgres schema (Supabase) — every table carries `tenant_id` and ships with default-deny RLS:

| Table         | Purpose                                              | Notes                                                                        |
| ------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| `users`       | Clerk-mirrored user records                          | `clerk_user_id` is the external key; `tenant_id` = user id for solo accounts |
| `apps`        | One row per generated app                            | `vercel_project_id`, `supabase_project_ref`, `scaffold_name`, status         |
| `runs`        | One row per agent invocation on an app               | `prompt`, `status`, `iteration_count`, `tokens_used`, timing                 |
| `actions`     | Append-only log of every executed action             | FK to `runs`; `kind`, `payload`, `result`, `duration_ms`                     |
| `connectors`  | Per-user OAuth grants via Nango                      | `provider`, `nango_connection_id`, `scopes` — never stores raw tokens        |
| `usage_daily` | Per-user token & run counters for budget enforcement | rolled up daily; primary key `(user_id, date)`                               |

A cross-tenant probe test in CI selects every row from every table as a non-owning tenant and asserts zero rows. New tables must add themselves to the probe.

### Budgets and verify criteria

Concrete numbers (subject to revision in `docs/adr/0002-agent-budgets.md` once seeded):

- **Max iterations per run:** 8 (plan→generate→run→verify→fix counts as one iteration)
- **Max tokens per run:** 200k input + 50k output
- **Per-user daily token cap:** 1M tokens — exceeded → run rejected at enqueue time
- **Per-run wall clock:** 10 minutes hard kill
- **Verify passes when:**
  1. `pnpm install && pnpm build` succeeds in the generated app
  2. `pnpm test` in the scaffold's smoke-test suite passes
  3. RLS probe test passes (post-MVP)
  4. No `// TODO`/placeholder markers remain in agent-written files
- **Verify fails → fix loop** unless iteration cap hit, in which case the run is paused and the user is asked.

### Required accounts and environment

To run the platform locally you'll need accounts and API keys for:

| Service      | Why                                               | Scope                                                       |
| ------------ | ------------------------------------------------- | ----------------------------------------------------------- |
| Clerk        | Platform auth                                     | One app per environment                                     |
| Supabase     | Platform DB + storage; also the per-app DB target | Two projects: `platform` + a generated-app template project |
| Vercel       | Platform host + Deploy API for generated apps     | Personal/team account with Deploy API access                |
| Nango        | OAuth for Slack & Google Drive connectors         | One Nango project; configure Slack + Google OAuth apps      |
| LLM provider | Powers the agent (via Vercel AI SDK)              | Anthropic or OpenAI key, billed per run                     |
| GitHub       | (optional) Generated-app source pushes            | OAuth app for repo creation                                 |

A stub `.env.example` will land at the repo root before the first feature milestone (currently missing — tracked).

### Threat model (summary)

The high-risk surfaces, in priority order:

1. **`run_shell` action** — the agent can execute arbitrary shell. Must run inside an isolated, network-restricted, ephemeral sandbox (container or microVM). Never on the platform host.
2. **Prompt injection into the agent** — user prompts plus connector data (Slack messages, Drive docs) flow into the LLM. Treat connector content as untrusted; structure prompts to keep tool-call decisions outside user-controlled text.
3. **Cross-tenant data leaks (SupaPwn-class)** — default-deny RLS on every platform table + automated cross-tenant probe in CI. New tables block CI until the probe covers them.
4. **OAuth token storage** — tokens live in Nango, never in our DB. The `connectors` table stores only Nango connection IDs.
5. **Secret scoping** — generated-app secrets live in that app's own Vercel/Supabase env. Platform secrets must never appear in scaffold templates or agent-written files.
6. **Deploy API blast radius** — the Vercel API token can create projects across an org. Scope to a dedicated team and rate-limit at the platform layer.

A full threat model with mitigations and residual risk per item lands in `docs/adr/0003-threat-model.md`.

---

## Tech stack

| Layer           | Choice                                                                            |
| --------------- | --------------------------------------------------------------------------------- |
| Runtime         | Node ≥ 20.11                                                                      |
| Language        | TypeScript 5.6 (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) |
| Package manager | pnpm 9 (workspaces)                                                               |
| Platform UI     | Next.js 15 (App Router)                                                           |
| Auth            | Clerk                                                                             |
| Agent           | LangGraph + Vercel AI SDK                                                         |
| DB / backend    | Supabase (Postgres, Auth, Storage, Edge Functions)                                |
| OAuth / sync    | Nango                                                                             |
| Deploy target   | Vercel Deploy API (per-app projects)                                              |
| UI kit          | Tailwind + shadcn/ui (in scaffolds)                                               |
| Tests           | Vitest (unit/integration) · Playwright (e2e, planned)                             |
| Lint / format   | ESLint 9 flat config + Prettier 3                                                 |
| CI              | GitHub Actions (lint · format-check · typecheck · test)                           |

---

## Local development

```bash
pnpm install
pnpm preflight    # lint + typecheck + test — required before opening a PR
```

Other useful scripts:

```bash
pnpm dev              # (per-workspace, once apps land)
pnpm lint             # eslint
pnpm lint:fix
pnpm format           # prettier
pnpm format:check
pnpm typecheck        # tsc --noEmit, recursive
pnpm test             # vitest
pnpm test:watch
pnpm build            # recursive
```

An `.env.example` will land alongside milestone 1 (Next.js scaffold + Clerk auth) — see [Roadmap](#roadmap).

---

## Repo conventions (non-negotiables)

These are enforced — by hooks, by CI, or by review.

- **Never commit `.env`, secrets, or credentials.** A `file-guard` hook blocks reads/writes of `.env`, SSH keys, and cloud creds.
- **Never edit `/migrations` manually** — use the migrate skill.
- **New runtime dependencies require an ADR** in `/docs/adr/` (directory created in milestone 0).
- **Default-deny RLS on every platform Postgres table**, plus a cross-tenant probe test. SupaPwn-class regressions block CI.
- **Agent runs are budgeted** — hard iteration cap + per-user daily token cap. No unbounded loops.
- **Always run `pnpm preflight`** before opening a PR.
- **Always run `pnpm lint && pnpm typecheck`** before committing.
- **ESLint flat config only.** Old `.eslintrc` files are ignored.
- **Generated apps run outside this repo.** Don't import their code into platform packages.

---

## Roadmap

Sequenced milestones — each one ends with something demoable. Dependencies flow top-to-bottom.

| #   | Milestone                       | Done when                                                                                                                              |
| --- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | **Foundations** _(in progress)_ | `infra/` and `docs/adr/` directories exist; `.env.example` checked in; ADR-0001 (stack selection) and ADR-0002 (agent budgets) written |
| 1   | **Platform shell**              | Next.js 15 app boots in `apps/web`; Clerk auth wired; empty dashboard route protected                                                  |
| 2   | **Platform DB + RLS**           | Supabase migrations for `users`/`apps`/`runs`/`actions` tables; default-deny RLS; cross-tenant probe test in CI                        |
| 3   | **Action Runner executor**      | `write_file` + `run_shell` + `deploy` actions execute end-to-end against a fixture scaffold; sandboxed `run_shell`                     |
| 4   | **`react-supabase` scaffold**   | Vite + React + Tailwind + shadcn/ui + Supabase client template clones cleanly via the runner                                           |
| 5   | **Single-pass agent (MVP)**     | LangGraph plan→generate→run path produces a deployed app from a prompt; **MVP demo unlocked**                                          |
| 6   | **Verify + fix loop**           | Verify stage runs the criteria above; fix loop iterates under cap; user-prompt-on-cap                                                  |
| 7   | **Connectors**                  | Nango integration for Slack + Google Drive; tokens never touch our DB                                                                  |
| 8   | **Hardening**                   | Threat-model items 1–6 fully mitigated; Playwright e2e suite covers the golden path                                                    |

Pre-milestone-0 status: monorepo, CI gate, ESLint/Vitest/TS configs, and the workspace skeleton for every package are in place. Each `apps/*` and `packages/*` workspace currently exports a single placeholder constant or type — implementations land milestone by milestone.

The four `CLAUDE-*.md` memory-bank files at the repo root are populated as work progresses; ADRs land under `docs/adr/` starting in milestone 0.
