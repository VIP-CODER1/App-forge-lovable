# Architecture Decision Records

This directory holds the **architectural** decision records for app-forge — durable choices that shape the system shape (auth provider, agent runtime, multitenancy model, deploy target, etc.).

## Architectural vs medium-weight decisions

We keep two registers:

- **ADRs (here, in `docs/adr/`)** — architectural choices: ones that change which dependencies, providers, or topologies the project commits to. Hard to reverse, cross-cutting, and worth a structured write-up. Required for any new runtime dependency (per [CLAUDE.md](../../CLAUDE.md) non-negotiables).
- **`CLAUDE-decisions.md`** at the repo root — medium-weight decisions: file-level patterns, naming conventions, library option choices that don't warrant a full ADR but are worth recording so future contributors don't relitigate them.

If you're unsure: would a new contributor be surprised by this choice and want to know _why_? If yes, ADR. If it's a "we picked the boring option, here's the one-line reason" — `CLAUDE-decisions.md`.

## Writing an ADR

1. Copy `template.md` to `NNNN-kebab-case-title.md`, where `NNNN` is the next free number.
2. Fill in **Status**, **Context**, **Decision**, **Alternatives considered**, and **Consequences**. Keep the tone direct; future-you is the audience.
3. Link the ADR back to whatever it ratifies — a migration, a config file, a code comment that says "see ADR-NNNN".
4. Open the PR with the ADR and the implementing change in the same diff so reviewers see the tradeoff alongside the code.

A superseded ADR isn't deleted — its **Status** is updated to `Superseded by ADR-XXXX`, and the new one cites it. The history matters.

## Index

<!-- ADRs land here as they're accepted. Newest entries at the bottom. -->

- [ADR-0001: Supabase multitenancy via shared Postgres + RLS + `current_tenant_id()`](0001-supabase-multitenancy.md) — Accepted 2026-05-04
- [ADR-0002: Stack selection](0002-stack-selection.md) — Accepted 2026-05-04
