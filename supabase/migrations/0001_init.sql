-- ============================================================================
-- Migration: 0001_init
-- Purpose:   Bootstrap platform tables (users, apps) with default-deny RLS.
-- Task:      M2.2 — see .claude/memory-bank/main/tasks/mvp.md
-- ============================================================================

-- ----------------------------------------------------------------------------
-- users — Clerk-mirrored user records.
-- Populated by the Clerk webhook handler (lands in M2.4).
-- ----------------------------------------------------------------------------
create table public.users (
  id            uuid primary key default gen_random_uuid(),
  clerk_user_id text not null unique,
  tenant_id     uuid not null,
  email         text not null,
  created_at    timestamptz not null default now()
);

-- tenant_id is the FK target for every tenant-scoped table. Solo accounts
-- (the only kind during MVP) have tenant_id = id, set at insert time.
create unique index users_tenant_id_idx on public.users(tenant_id);
create index        users_clerk_user_id_idx on public.users(clerk_user_id);

alter table public.users enable row level security;
-- Default-deny: zero policies = no access for anon or authenticated roles.
-- Service role bypasses RLS and is used by the Clerk webhook + agent worker.

-- ----------------------------------------------------------------------------
-- apps — one row per generated app.
-- ----------------------------------------------------------------------------
create table public.apps (
  id                   uuid primary key default gen_random_uuid(),
  tenant_id            uuid not null references public.users(tenant_id) on delete cascade,
  name                 text not null,
  scaffold_name        text not null,
  vercel_project_id    text,
  supabase_project_ref text,
  status               text not null check (status in ('pending','building','ready','failed')),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index apps_tenant_id_idx on public.apps(tenant_id);
create index apps_status_idx    on public.apps(status);

alter table public.apps enable row level security;

-- ----------------------------------------------------------------------------
-- updated_at auto-bumper — used by every table that has updated_at.
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger apps_set_updated_at
  before update on public.apps
  for each row execute function public.set_updated_at();
