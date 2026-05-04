import Link from 'next/link';

/**
 * Server component — no client-side activeness yet (post-MVP polish).
 * Reaching for `usePathname` to highlight the active link is M1.5+.
 */
export function Sidebar() {
  return (
    <aside
      style={{
        gridArea: 'sidebar',
        borderRight: '1px solid #e5e7eb',
        padding: '1.5rem 1rem',
        background: '#fafafa',
      }}
    >
      <Link
        href="/dashboard"
        style={{ fontWeight: 600, fontSize: '1.125rem', textDecoration: 'none', color: '#111' }}
      >
        app-forge
      </Link>
      <nav aria-label="Primary" style={{ marginTop: '2rem' }}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.5rem' }}>
          <li>
            <Link href="/dashboard" style={navLinkStyle}>
              Dashboard
            </Link>
          </li>
          <li>
            <Link href="/build" style={navLinkStyle}>
              Build
            </Link>
          </li>
        </ul>
      </nav>
    </aside>
  );
}

const navLinkStyle = {
  display: 'block',
  padding: '0.5rem 0.75rem',
  borderRadius: '0.375rem',
  textDecoration: 'none',
  color: '#374151',
  minHeight: '44px',
  lineHeight: '1.75rem',
} as const;
