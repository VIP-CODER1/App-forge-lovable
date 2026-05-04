-- ============================================================================
-- Down migration for 0001_init.
-- Drops in reverse dependency order: trigger -> function -> apps -> users.
-- ============================================================================

drop trigger if exists apps_set_updated_at on public.apps;
drop function if exists public.set_updated_at();
drop table    if exists public.apps;
drop table    if exists public.users;
