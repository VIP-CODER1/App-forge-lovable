import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-[240px_1fr] grid-rows-[auto_1fr]">
      <Sidebar />
      <Topbar />
      <main id="main-content" className="overflow-auto p-8">
        {children}
      </main>
    </div>
  );
}
