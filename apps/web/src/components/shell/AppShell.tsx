import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/**
 * Authenticated-route layout shell — sidebar + topbar + main content.
 * Used by the /dashboard, /build, /apps route groups.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '240px 1fr',
        gridTemplateRows: 'auto 1fr',
        gridTemplateAreas: '"sidebar topbar" "sidebar main"',
        minHeight: '100vh',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <Sidebar />
      <Topbar />
      <main
        id="main-content"
        style={{ gridArea: 'main', padding: '2rem', overflow: 'auto' }}
      >
        {children}
      </main>
    </div>
  );
}
