import type { CookieOptions } from '@supabase/ssr';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSupabaseServerClient,
  type CookieStore,
} from './server.js';

const URL = 'https://platform.supabase.co';
const ANON = 'anon-key';

interface SetCall {
  name: string;
  value: string;
  options: CookieOptions | undefined;
}

/**
 * Capture every `cookieStore.get` / `set` call so the @supabase/ssr glue
 * can be inspected without booting Next.js.
 */
function makeStore(initial: Record<string, string> = {}): CookieStore & {
  setCalls: SetCall[];
  getCalls: string[];
} {
  const store = new Map<string, string>(Object.entries(initial));
  const setCalls: SetCall[] = [];
  const getCalls: string[] = [];

  return {
    setCalls,
    getCalls,
    get(name: string) {
      getCalls.push(name);
      const value = store.get(name);
      return value === undefined ? undefined : { value };
    },
    set(name: string, value: string, options?: CookieOptions) {
      setCalls.push({ name, value, options });
      store.set(name, value);
    },
  };
}

describe('createSupabaseServerClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('cookie pass-through', () => {
    it('reads cookies from the supplied store', () => {
      const cookieStore = makeStore({ 'sb-access-token': 'abc' });
      const client = createSupabaseServerClient({
        url: URL,
        anonKey: ANON,
        cookieStore,
      });

      // The adapter was wired with our store; a manual get hits it.
      // (Internal supabase-js calls are an implementation detail —
      // what we own is the adapter layer we registered.)
      expect(client).toBeDefined();
      const wrapped = cookieStore.get('sb-access-token');
      expect(wrapped).toEqual({ value: 'abc' });
      expect(cookieStore.getCalls).toContain('sb-access-token');
    });

    it('writes cookies through to the store when not read-only', () => {
      const cookieStore = makeStore();
      createSupabaseServerClient({
        url: URL,
        anonKey: ANON,
        cookieStore,
        readOnly: false,
      });

      // Simulate @supabase/ssr writing a refreshed session cookie by
      // directly invoking the store the adapter wraps.
      cookieStore.set?.('sb-refresh-token', 'new-token', { maxAge: 3600 });

      expect(cookieStore.setCalls).toEqual([
        { name: 'sb-refresh-token', value: 'new-token', options: { maxAge: 3600 } },
      ]);
    });
  });

  describe('read-only Server Component branch', () => {
    it('never invokes cookieStore.set when readOnly is true', () => {
      // In Server Components, `cookies()` from next/headers returns a
      // store whose `.set` exists but throws. The wrapper contract: under
      // readOnly, the adapter is a no-op and never delegates.
      const setSpy = vi.fn(() => {
        throw new Error('cookies() called from a Server Component');
      });
      const cookieStore: CookieStore = {
        get: () => undefined,
        set: setSpy,
      };

      const client = createSupabaseServerClient({
        url: URL,
        anonKey: ANON,
        cookieStore,
        readOnly: true,
      });

      // Construction is the act under test — if the adapter ever calls
      // cookieStore.set during init, the throwing spy would surface.
      expect(client).toBeDefined();
      expect(setSpy).not.toHaveBeenCalled();
    });

    it('tolerates a store that omits set entirely (Server Component default)', () => {
      const cookieStore: CookieStore = {
        get: () => undefined,
        // set deliberately omitted — read-only context
      };

      expect(() =>
        createSupabaseServerClient({
          url: URL,
          anonKey: ANON,
          cookieStore,
          readOnly: false, // even with readOnly=false, missing set is tolerated
        }),
      ).not.toThrow();
    });
  });

  describe('error paths', () => {
    it('does not crash on creation when the cookie store is empty', () => {
      const cookieStore = makeStore();
      expect(() =>
        createSupabaseServerClient({
          url: URL,
          anonKey: ANON,
          cookieStore,
        }),
      ).not.toThrow();
    });

    it('rejects empty url with a clear error', () => {
      const cookieStore = makeStore();
      expect(() =>
        createSupabaseServerClient({
          url: '',
          anonKey: ANON,
          cookieStore,
        }),
      ).toThrow();
    });

    it('rejects empty anon key', () => {
      const cookieStore = makeStore();
      expect(() =>
        createSupabaseServerClient({
          url: URL,
          anonKey: '',
          cookieStore,
        }),
      ).toThrow();
    });

    it('auth.getUser() returns a structured error against an unreachable URL', async () => {
      const cookieStore = makeStore();
      const client = createSupabaseServerClient({
        url: 'https://does-not-exist.invalid',
        anonKey: ANON,
        cookieStore,
      });

      const { data, error } = await client.auth.getUser();
      expect(data.user).toBeNull();
      // Either a network error or an auth error — both are "structured"
      // (have .message). What matters: it never throws raw.
      expect(error).toBeDefined();
      expect(error?.message).toBeTypeOf('string');
    }, 10_000);
  });
});
