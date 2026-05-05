# Decisions — lovable-clone

Lightweight ADR log. When an architectural or tooling choice is made, log it here so future sessions don't re-litigate it.

For heavy decisions, use a full ADR in `/docs/adr/`. This file is for the medium-weight ones — "we're using X over Y because Z" that don't merit a full doc but also shouldn't be forgotten.

---

## YYYY-MM-DD — <decision title>

**Context:** <what prompted this>
**Options considered:** <1-2 alternatives>
**Decision:** <what we chose>
**Consequences:** <what this makes easier / harder>
**Revisit when:** <a signal that this decision should be reconsidered>

---

<!-- Newest entries at the top. Never edit past entries — supersede with a new one. -->

## 2026-05-04 — Sidebar brand link goes to `/`, not `/dashboard`

**Context:** The `app-forge` logo+text in the AppShell sidebar was pointing back to `/dashboard` — clicking it from `/dashboard` was a no-op, and the user wanted a way back to the public landing.
**Options considered:** (a) keep at `/dashboard` (current), (b) point to `/` (public landing).
**Decision:** Logo = home (`/`); nav items = sections. Standard convention. `aria-label="app-forge home"` makes the cross-area navigation explicit for screen readers.
**Consequences:** clicking the brand from a protected route lands you back in the public surface — desirable for hero/marketing access; potential surprise for users who expect "dashboard home." Mitigated by the dedicated `Dashboard` nav item right below.
**Revisit when:** dashboard becomes the canonical landing for power users and we drop the public marketing surface.

---

## 2026-05-04 — Project-specific CLAUDE.md content lives OUTSIDE the boilerplate markers

**Context:** First `setup.sh` re-run wiped the substantive CLAUDE.md (stack, architecture summary, folder conventions, non-negotiables, gotchas) because that content lived inside `<!-- BEGIN CLAUDE-SDLC-BOILERPLATE --> … <!-- END … -->` markers. The boilerplate considers everything between those markers "managed" and replaces it on every run. The script's docstring warns about this, but in practice the *whole* substantive doc had been authored inside the markers.
**Options considered:** (a) accept periodic clobbering and re-restore from session memory (manual, lossy), (b) move project content above/below the markers and let only generic boilerplate live inside (durable).
**Decision:** Project content lives **above** the BEGIN/END markers; the marker block holds only the generic Skills / Subagents / Hooks lists the boilerplate ships. Future `setup.sh` re-runs are non-destructive.
**Consequences:** survives idempotent re-installs; trade-off is a slightly longer CLAUDE.md (no consolidation between sections that look alike on the surface, e.g. there are two "Stack" headings — one project-specific above, one boilerplate-template below).
**Revisit when:** the boilerplate adds a stable region for project content (current setup.sh has none), at which point we can consolidate.

---

## 2026-05-04 — `apps/web/src/lib/supabase/server.ts` defaults `readOnly: true`

**Context:** Security-auditor 2026-05-04 flagged the wrapper's `readOnly = false` default as fail-open. App Router Server Components are the dominant caller and `cookies().set` from `next/headers` *throws* in that context. Default-false meant any RSC forgetting the flag = uncaught DoS on session refresh.
**Options considered:** (a) keep `false` and rely on every caller remembering, (b) default to `true` and require explicit opt-in for write contexts (Route Handlers / Server Actions), (c) auto-detect via `try/catch` around `set` (the official @supabase/ssr Next guide).
**Decision:** Default to `true`. Route Handlers / Server Actions explicitly pass `readOnly: false`. The 8-case test suite's read-only branch confirms.
**Consequences:** RSCs are safe by default; the explicit-opt-in for writes makes it obvious at the call site that cookies will be written. Trade-off: forgetting `readOnly: false` in a Route Handler silently no-ops cookie writes (pure-deny → broken refresh). Mitigation: that path has its own test (the "writes cookies through" case).
**Revisit when:** the `@supabase/ssr` migration to `getAll/setAll` lands — that API removes the read-only ambiguity entirely.

---

## 2026-05-04 — ESLint flat config composed manually, not via `eslint-config-next/flat`

**Context:** Adding React + Next.js rules to the root `eslint.config.mjs` for `apps/web/**/*.{ts,tsx}`. Two paths: import the official flat preset, or compose `eslint-plugin-react` + `eslint-plugin-react-hooks` + `@next/eslint-plugin-next` manually.
**Options considered:** (a) `import next from 'eslint-config-next/flat'` — official, less code, but the preset's stability across Next 15 minors is uneven, (b) manual composition — slightly more lines but no tracking of a moving target.
**Decision:** Manual composition. Two rule exceptions encoded:
- `react/react-in-jsx-scope` off (App Router uses the new JSX transform).
- `@next/next/no-html-link-for-pages` off (Pages router rule; we're App Router only).
- `apps/web/next-env.d.ts` ignored (Next-generated triple-slash references).
**Consequences:** stable lint config that doesn't churn with Next 15 minor bumps. Cost: three plugins to maintain instead of one preset. **Revisit when:** the flat preset stabilises across two consecutive Next majors with no breaking changes.

---

## 2026-05-04 — Boilerplate `setup.sh` only inspects root `package.json` for stack detection

**Context:** Boilerplate's `detect_stack()` greps the root `package.json` for `react`/`next`/DB drivers to install stack-gated agents (accessibility-expert, design-reviewer, database-expert). In a pnpm monorepo the framework deps live in `apps/*/package.json` workspaces, so `setup.sh` re-runs on this repo never trip the gates.
**Options considered:** (a) patch `setup.sh` to recurse into workspace `package.json`s (real fix, requires a fork or upstream contribution), (b) add placeholder `next`/`react`/`@supabase/supabase-js` to root devDeps, run setup, remove (hacky), (c) manually copy stack-gated agents from `Claude-Boilerplate/.claude/agents/stack-gated/` (bypasses the script).
**Decision:** Use (b) for the demo flow — root devDep "trick" — then strip the placeholder deps. Long-term path is (a) when the boilerplate is owned project-side.
**Consequences:** repeated re-runs require the same dance. Documenting it here so future contributors don't re-discover the limitation.
**Revisit when:** boilerplate evolves to handle workspace projects, or we fork it.

---

## 2026-05-04 — Stub agent auto-detects LLM provider (OpenAI or Google) by env key

**Context:** [ADR-0002](docs/adr/0002-stack-selection.md) names OpenAI as the day-one default and provider-agnosticism as a constraint. Mid-development, hitting the OpenAI free-tier billing wall is common; Google AI Studio offers a generous free tier on `gemini-2.0-flash` for the same planning-style prompts.
**Options considered:** (a) hard-coded OpenAI, fail closed if no key — strict ADR reading, but blocks contributors without an OpenAI billing account; (b) `LLM_PROVIDER` env switch — explicit but two env vars to remember; (c) auto-detect by which key is present.
**Decision:** Auto-detect — if `GOOGLE_GENERATIVE_AI_API_KEY` is set, use Gemini; else if `OPENAI_API_KEY` is set, use GPT; else 500 with a hint. Implemented in [apps/web/src/app/api/chat/route.ts](apps/web/src/app/api/chat/route.ts) via a `pickModel()` helper. Response carries an `x-app-forge-llm-provider` header for debugging.
**Consequences:** zero-config provider swap (just paste the key in `.env.local`); honors ADR-0002's provider-agnosticism (still only depends on `ai` + provider package abstractions, never a vendor SDK directly). Cost: two provider packages installed (`@ai-sdk/openai`, `@ai-sdk/google`) — bundle impact is server-only, no client penalty. The *production* default LLM remains OpenAI per ADR-0002 — this is a developer-ergonomics decision, not a default-provider change.
**Revisit when:** the M5 agent runtime needs explicit per-run provider selection (e.g. to A/B test provider quality) — at that point promote to a typed config object, not env-flag magic.

---

## 2026-05-04 — Tailwind CSS extends from scaffolds to the platform UI

**Context:** [ADR-0002 → UI kit](docs/adr/0002-stack-selection.md) names Tailwind + shadcn/ui with the qualifier "(in scaffolds)" — meaning the generated apps. Building the platform's landing/dashboard surfaced the question: hand-rolled CSS / CSS Modules for the platform, or extend Tailwind across the boundary?
**Options considered:** (a) inline styles + CSS Modules for platform, Tailwind only in scaffolds — preserves separation but doubles the styling vocabulary; (b) Tailwind everywhere — one styling system, shared with scaffolds.
**Decision:** Tailwind v3 in `apps/web` too. Setup: `tailwindcss@^3.4`, `postcss@^8.4`, `autoprefixer@^10.4` as devDeps; config at `apps/web/tailwind.config.ts`; globals at `apps/web/src/app/globals.css` with `@tailwind` directives.
**Consequences:** one less mental model for contributors; landing/dashboard ship with the same dark-theme tokens we'll use in scaffolds; shadcn/ui (v3-based) drops in cleanly later. Cost: a small Tailwind build step in the platform's `next dev`/`next build` pipeline (negligible). Replaces the inline-`style` blocks in [apps/web/src/app/page.tsx](apps/web/src/app/page.tsx).
**Revisit when:** shadcn migrates to Tailwind v4 and we want to follow; or if the platform UI grows to where atomic classes hurt readability and we want CSS-in-JS.

---
