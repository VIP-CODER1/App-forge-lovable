/**
 * Server-only env-var validation. Throws clear errors instead of letting
 * downstream code surface "undefined is not an object" deep in Clerk /
 * Supabase internals.
 *
 * Per-var grouping mirrors `.env.example` at the repo root.
 */

export interface PlatformEnv {
  clerk: {
    publishableKey: string;
    secretKey: string;
  };
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey: string | undefined;
  };
}

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(
      `Missing required env var: ${name}. See .env.example at the repo root.`,
    );
  }
  return value;
}

function optional(name: string): string | undefined {
  const value = process.env[name];
  return value === undefined || value === '' ? undefined : value;
}

let cached: PlatformEnv | undefined;

export function getPlatformEnv(): PlatformEnv {
  if (cached !== undefined) return cached;

  cached = {
    clerk: {
      publishableKey: required('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY'),
      secretKey: required('CLERK_SECRET_KEY'),
    },
    supabase: {
      url: required('NEXT_PUBLIC_SUPABASE_URL'),
      anonKey: required('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
      serviceRoleKey: optional('SUPABASE_SERVICE_ROLE_KEY'),
    },
  };

  return cached;
}
