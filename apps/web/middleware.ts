// Required env vars (see .env.example at the repo root):
//   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
//   CLERK_SECRET_KEY
//
// Routing protections land in M1.4 (this milestone) — for now this
// middleware is a no-op pass-through that just registers Clerk so the
// auth() helper resolves in route handlers.

import { clerkMiddleware } from '@clerk/nextjs/server';

export default clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next internals + static files unless found in search params.
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always match API + tRPC routes.
    '/(api|trpc)(.*)',
  ],
};
