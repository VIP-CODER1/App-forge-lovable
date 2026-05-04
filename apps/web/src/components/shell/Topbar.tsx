import { UserButton } from '@clerk/nextjs';

export function Topbar() {
  return (
    <header
      style={{
        gridArea: 'topbar',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        padding: '0.75rem 2rem',
        borderBottom: '1px solid #e5e7eb',
        gap: '1rem',
      }}
    >
      <a
        href="#main-content"
        style={{
          position: 'absolute',
          left: '-9999px',
          top: 'auto',
          width: 1,
          height: 1,
          overflow: 'hidden',
        }}
      >
        Skip to main content
      </a>
      <UserButton afterSignOutUrl="/" />
    </header>
  );
}
