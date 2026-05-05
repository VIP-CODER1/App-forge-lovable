import { UserButton } from '@clerk/nextjs';

export function Topbar() {
  return (
    <header className="flex items-center justify-end gap-4 border-b border-border px-8 py-3">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-fg focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-bg"
      >
        Skip to main content
      </a>
      <UserButton />
    </header>
  );
}
