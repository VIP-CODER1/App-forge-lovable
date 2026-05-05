import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { Logo } from '../components/logo';
import { PromptComposer } from '../components/prompt-composer';

export default async function HomePage() {
  const { userId } = await auth();
  const signedIn = userId !== null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-6 py-5 sm:px-10">
        <Link href="/" className="flex items-center gap-2 text-fg">
          <Logo size={26} className="text-accent" />
          <span className="text-base font-semibold tracking-tight">app-forge</span>
        </Link>
        <nav className="flex items-center gap-2">
          {signedIn ? (
            <Link
              href="/dashboard"
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-bg transition hover:bg-accent-hover"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/sign-up"
                className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-fg transition hover:border-fg/30"
              >
                Sign Up
              </Link>
              <Link
                href="/sign-in"
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-bg transition hover:bg-accent-hover"
              >
                Sign In
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="flex flex-1 items-start justify-center px-6 pb-24 pt-16 sm:pt-24">
        <div className="flex w-full max-w-2xl flex-col items-center gap-8">
          <Logo size={56} className="text-accent" />
          <div className="flex flex-col items-center gap-3 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-fg sm:text-5xl">
              Build something with app-forge
            </h1>
            <p className="text-lg text-muted">
              Create apps and websites by chatting with AI
            </p>
          </div>
          <PromptComposer signedIn={signedIn} />
        </div>
      </main>
    </div>
  );
}
