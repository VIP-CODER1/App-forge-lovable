import type { SVGProps } from 'react';

export function Logo({
  size = 28,
  className,
  ...props
}: { size?: number; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M16 4c-2.5 3-2.5 6 0 9 2.5-3 2.5-6 0-9z" />
      <path d="M28 16c-3-2.5-6-2.5-9 0 3 2.5 6 2.5 9 0z" />
      <path d="M16 28c2.5-3 2.5-6 0-9-2.5 3-2.5 6 0 9z" />
      <path d="M4 16c3 2.5 6 2.5 9 0-3-2.5-6-2.5-9 0z" />
      <circle cx="16" cy="16" r="2.2" />
    </svg>
  );
}
