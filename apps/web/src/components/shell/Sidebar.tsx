import Link from 'next/link';
import { Logo } from '../logo';

export function Sidebar() {
  return (
    <aside className="row-span-2 border-r border-border bg-surface/50 px-4 py-6">
      <Link
        href="/"
        aria-label="app-forge home"
        className="flex items-center gap-2 px-2 text-fg"
      >
        <Logo size={22} className="text-accent" />
        <span className="text-base font-semibold tracking-tight">
          app-forge
        </span>
      </Link>
      <nav aria-label="Primary" className="mt-8">
        <ul className="grid list-none gap-1 p-0">
          <li>
            <Link href="/dashboard" className={navLinkClass}>
              Dashboard
            </Link>
          </li>
          <li>
            <Link href="/build" className={navLinkClass}>
              Build
            </Link>
          </li>
        </ul>
      </nav>
    </aside>
  );
}

const navLinkClass =
  'block rounded-md px-3 py-2 text-sm text-muted transition hover:bg-bg/60 hover:text-fg';
