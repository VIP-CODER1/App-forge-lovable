import { SignedIn, SignedOut, SignInButton, SignUpButton } from '@clerk/nextjs';
import Link from 'next/link';
import { TodayBadge } from '../components/today-badge';

export default function HomePage() {
  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        padding: '4rem 2rem',
        maxWidth: '720px',
        margin: '0 auto',
      }}
    >
      <h1 style={{ fontSize: '2.5rem', margin: 0 }}>app-forge</h1>
      <p style={{ fontSize: '1.25rem', color: '#374151', marginTop: '0.5rem' }}>
        Turn a sentence into a deployed app. Browser-only. No code required.
      </p>

      <section
        aria-label="Three differentiators"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginTop: '2.5rem',
        }}
      >
        <article style={cardStyle}>
          <h2 style={cardHeadingStyle}>Structured actions</h2>
          <p style={cardBodyStyle}>
            Every step is a typed action — auditable, replayable.
          </p>
        </article>
        <article style={cardStyle}>
          <h2 style={cardHeadingStyle}>Bounded loop</h2>
          <p style={cardBodyStyle}>
            Hard iteration caps + per-user token budgets. No runaway autonomy.
          </p>
        </article>
        <article style={cardStyle}>
          <h2 style={cardHeadingStyle}>Security by default</h2>
          <p style={cardBodyStyle}>
            Default-deny RLS + cross-tenant probe in CI on every generated app.
          </p>
        </article>
      </section>

      <div
        style={{
          marginTop: '2.5rem',
          display: 'flex',
          gap: '0.75rem',
          alignItems: 'center',
        }}
      >
        <SignedOut>
          <SignInButton mode="modal">
            <button type="button" style={primaryButtonStyle}>
              Sign in
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button type="button" style={secondaryButtonStyle}>
              Sign up
            </button>
          </SignUpButton>
        </SignedOut>
        <SignedIn>
          <Link href="/dashboard" style={primaryButtonStyle}>
            Go to dashboard
          </Link>
        </SignedIn>
      </div>

      <footer
        style={{
          marginTop: '4rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid #e5e7eb',
          color: '#6b7280',
          fontSize: '0.875rem',
        }}
      >
        Today is <TodayBadge />.
      </footer>
    </main>
  );
}

const cardStyle = {
  border: '1px solid #e5e7eb',
  borderRadius: '0.5rem',
  padding: '1rem 1.25rem',
} as const;

const cardHeadingStyle = {
  fontSize: '1rem',
  fontWeight: 600,
  margin: 0,
} as const;

const cardBodyStyle = {
  fontSize: '0.9375rem',
  color: '#4b5563',
  marginTop: '0.5rem',
  marginBottom: 0,
} as const;

const primaryButtonStyle = {
  background: '#111827',
  color: 'white',
  border: 'none',
  padding: '0.625rem 1.25rem',
  borderRadius: '0.375rem',
  fontSize: '0.9375rem',
  cursor: 'pointer',
  textDecoration: 'none',
  display: 'inline-block',
  minHeight: '44px',
  lineHeight: '1.5',
} as const;

const secondaryButtonStyle = {
  background: 'transparent',
  color: '#111827',
  border: '1px solid #d1d5db',
  padding: '0.625rem 1.25rem',
  borderRadius: '0.375rem',
  fontSize: '0.9375rem',
  cursor: 'pointer',
  minHeight: '44px',
  lineHeight: '1.5',
} as const;
