import type { CookieOptions } from '@supabase/ssr';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Minimal abstraction over `next/headers` cookie store. Lets the server-side
 * Supabase client read & write Clerk-managed session cookies without
 * importing `next/headers` directly — the indirection makes this file unit-
 * testable without booting the Next.js request lifecycle.
 */
export interface CookieStore {
  get(name: string): { value: string } | undefined;
  set?(name: string, value: string, options?: CookieOptions): void;
}

export interface SupabaseServerClientConfig {
  url: string;
  anonKey: string;
  cookieStore: CookieStore;
  /**
   * Server Components are the dominant caller in App Router and `cookies()`
   * from `next/headers` returns a store whose `.set` *exists but throws*
   * there. Default `true` (fail-closed) — explicitly pass `false` from
   * Route Handlers / Server Actions where writes are legal. Flipping the
   * default after the security-auditor 2026-05-04 pass.
   */
  readOnly?: boolean;
}

/**
 * Build a request-scoped Supabase client that reads the auth cookie via the
 * provided `cookieStore`. Caller is responsible for *not* sharing the
 * returned client across requests — the cookie state is captured at create
 * time.
 */
export function createSupabaseServerClient(
  config: SupabaseServerClientConfig,
): SupabaseClient {
  const { url, anonKey, cookieStore, readOnly = true } = config;

  return createServerClient(url, anonKey, {
    cookies: {
      get(name: string): string | undefined {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions): void {
        if (readOnly || !cookieStore.set) return;
        cookieStore.set(name, value, options);
      },
      remove(name: string, options: CookieOptions): void {
        if (readOnly || !cookieStore.set) return;
        cookieStore.set(name, '', { ...options, maxAge: 0 });
      },
    },
  });
}
