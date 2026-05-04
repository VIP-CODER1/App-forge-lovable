# lovable-clone

## Stack

- Language: TypeScript (Node 20+)
- Framework: Next.js 15 (App Router) for `apps/web`; LangGraph + Vercel AI SDK in `apps/agent`
- Package manager: pnpm (workspaces; see `pnpm-workspace.yaml`)
- Test runner: Vitest (root config), Playwright for e2e (added in step 6)
- Lint / format: ESLint 9 (flat config) + Prettier
- CI: GitHub Actions (`.github/workflows/ci.yml` — lint, format-check, typecheck, test)

## Architecture (5-line summary)

app-forge turns a natural-language prompt into a deployed React+Supabase app. `apps/web` is the platform UI (Clerk auth, dashboard, builder chat). `apps/agent` runs a LangGraph loop (plan → generate-actions → run → verify → fix) that emits structured ops into `packages/action-runner`. `packages/scaffolds` holds the template the runner clones; `packages/connectors` wraps Nango for Slack/Drive OAuth. Generated apps deploy to per-app Vercel projects via the Deploy API.

## Folder conventions

- `/apps/web` — Next.js 15 platform: routes, server actions, dashboard, builder UI
- `/apps/agent` — LangGraph worker: agent nodes, prompt templates, run orchestration
- `/packages/action-runner` — structured action types + executor (write_file, run_shell, deploy)
- `/packages/connectors` — Nango client + per-connector schemas (slack, google_drive)
- `/packages/scaffolds` — template apps the agent clones (MVP: react-supabase)
- `/infra` — Supabase migrations, Vercel deploy config, Nango config
- `/docs/adr` — architecture decision records (one per medium-weight choice)

## Non-negotiables

- Never commit `.env`, secrets, or credentials
- Never edit `/migrations` manually — use the migrate skill
- Never introduce new runtime dependencies without an ADR in `/docs/adr/`
- Platform Postgres tables ship with **default-deny RLS** + a cross-tenant probe test (SupaPwn-class regressions block CI)
- Agent runs are budgeted — hard cap on iterations + per-user daily token cap; no unbounded loops
- Always run `pnpm preflight` before opening a PR
- Always run `pnpm lint && pnpm typecheck` before committing

## Common gotchas

- pnpm workspace: package names are `@app-forge/*`. Add new workspace deps with `workspace:*` ranges.
- ESLint flat config (`eslint.config.mjs`) — old `.eslintrc` files are ignored.
- The `pre-write-lint` hook runs on every Write/Edit; if it blocks, fix the file rather than bypassing.
- Generated apps run **outside** this repo (deployed Vercel projects). Don't import their code into platform packages.
- Secrets for generated apps live in their own Vercel/Supabase env — never inline a key into scaffold templates.

## How to run locally

```
pnpm install
pnpm preflight    # lint + typecheck + test
```

## Memory-bank companion files

At the repo root:

- `CLAUDE-activeContext.md` — what's in progress NOW (update each work session)
- `CLAUDE-patterns.md` — reusable patterns this codebase has adopted
- `CLAUDE-decisions.md` — ADR-lite log of medium-weight choices
- `CLAUDE-troubleshooting.md` — weird bugs and their fixes

Say "update memory bank" to refresh them from the current session.

<!-- BEGIN CLAUDE-SDLC-BOILERPLATE -->
<!--
  This block is managed by claude-sdlc-boilerplate.
  Re-run setup.sh to regenerate. Edit freely — your edits outside
  this block are preserved. Edits inside may be overwritten.
-->

## Stack

- Language: TypeScript
- Framework: Node
- Package manager: pnpm
- Test runner: pnpm
- Lint / format: pnpm
- CI: TODO-fill-in

## Architecture (5-line summary)

<!-- TODO: Fill in core domains, key boundaries, primary data flow.
     Keep it to 5 lines. If you need more, link to an ADR. -->

## Folder conventions

<!-- TODO: List the top-level folders and what lives in each.
     Example:
     - /src/app      — routes, server actions
     - /src/lib      — pure domain logic, no I/O
     - /src/infra    — DB, HTTP, external clients
     - /tests        — unit + integration -->

## Non-negotiables

- Never commit `.env`, secrets, or credentials
- Never edit `/migrations` manually — use the migrate skill
- Never introduce new runtime dependencies without an ADR in `/docs/adr/`
- Always run `pnpm test` before opening a PR
- Always run `pnpm run lint` before committing
<!-- TODO: Add project-specific non-negotiables -->

## Common gotchas

<!-- TODO: Non-obvious things that trip people up. Examples:
     - Module X uses legacy callback style — see /src/legacy/README
     - Feature flag service has a 30s cache — don't poll in loops
     - Test DB resets between suites, not between tests -->

## How to run locally

```
pnpm install
pnpm run dev
```

## Memory-bank companion files

At the repo root:

- `CLAUDE-activeContext.md` — what's in progress NOW (update each work session)
- `CLAUDE-patterns.md` — reusable patterns this codebase has adopted
- `CLAUDE-decisions.md` — ADR-lite log of medium-weight choices
- `CLAUDE-troubleshooting.md` — weird bugs and their fixes

Say "update memory bank" to refresh them from the current session.

## Skills available (13)

Run any with `/<skill-name>`. All are trigger-tuned — the right one usually fires without naming it.

### Planning & design

- `/planning` — concrete implementation plan before any code
- `/spec:create / decompose / execute` — three-stage workflow for big features with code-copy into tasks
- `/ui-planner` — component breakdown, state, flows, a11y, responsive

### Implementation & testing

- `/feature-implementation` — end-to-end feature build; loads references on-demand
- `/write-tests` — unit/integration/e2e with edge-case enumeration
- `/debug` — strict repro → failing test → fix → regression loop

### Quality & review

- `/validate-and-fix` — auto-discover lint/typecheck/test, parallel run, categorize, fix
- `/code-review` — correctness/security/coverage, severity-grouped findings
- `/write-docs` — READMEs, ADRs, runbooks, inline docs, API refs

### Ship & maintain

- `/git:commit` — read repo style, match convention, write specific message
- `/pr` — pre-flight lint/test, structured title/body/test-plan/rollback
- `/checkpoint:create / restore / list` — named git-stash snapshots
- `/dependency-upgrade` — one-at-a-time safe bumps with changelog + suite

## Subagents available

Dispatch them to parallelize work and keep the main session's context clean.

### Always-on

- `test-runner` — iterates failing tests until green (own context, can write code)
- `reviewer` — read-only self-review before PR; structured findings
- `researcher` — gathers external context (docs, PRs, blog posts) without touching code
- `refactoring-expert` — Fowler-style behavior-preserving incremental loop
- `security-auditor` — OWASP-driven deeper-than-review security pass

### Stack-gated (installed only when your stack triggers the gate)

<!-- The installer copies these into `.claude/agents/` only if the stack detects frontend / database / docker. -->

- `accessibility-expert` — WCAG/ARIA/keyboard/a11y tooling (frontend)
- `design-reviewer` — UI/UX post-build review (frontend)
- `database-expert` — query plans, indexes, N+1, migration safety (DB)
- `docker-expert` — multi-stage, caching, size, hardening (Docker)

## Hooks active in this repo

Deterministic guarantees, not prompts. See `.claude/settings.json` for the wiring.

### PreToolUse

- **file-guard** — blocks reads/writes of `.env`, SSH keys, cloud creds — including through shell pipelines like `find | xargs cat`. Override with `FILE_GUARD_OVERRIDE=1`.
- **pre-write-lint** — runs the project linter on files being edited; blocks the tool call on failure.

### PostToolUse

- **check-code-quality** — flags `// ...` placeholder stubs, silent `any`/`as any`, `_foo` unused-param drift that lint won't catch.
- **post-write-test** — runs adjacent tests (`foo.test.ts`, `test_foo.py`, etc.) after each edit.

### Stop

- **create-checkpoint** — git-stash snapshot of the working tree. Restore later with `/checkpoint:restore`.
- **session-summary** — structured log of files changed + commits to `.claude/logs/session-YYYYMMDD.log`.
- **memory-bank-nudge** — advisory reminder when source changed but no `CLAUDE-*.md` memory-bank file was updated. Disable with `CLAUDE_SDLC_MEMORY_NUDGE=0`.

<!-- END CLAUDE-SDLC-BOILERPLATE -->
