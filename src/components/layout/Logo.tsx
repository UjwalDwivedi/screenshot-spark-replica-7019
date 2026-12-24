export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path d="M7 24.5C7 13.5 13 7.5 24.5 7.5c0 11-6 17-17.5 17Z" className="fill-primary-foreground" opacity="0.92" />
      <path d="M7.5 24 17 14.5" className="stroke-primary" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M21.5 15.5c2.6 3.3 4 5.200 4 7.100a4 4 0 0 1-8 0c0-1.900 1.400-3.800 4-7.100Z"
        className="fill-teal stroke-primary"
        strokeWidth="1.400"
      />
    </svg>
  );
}
