export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="15" className="fill-primary" />
      <path
        className="fill-primary-foreground"
        d="M32 12l4.8 13.2L50 30l-13.2 4.8L32 48l-4.8-13.2L14 30l13.2-4.8z"
      />
      <circle cx="47" cy="46" r="3.5" className="fill-primary-foreground" />
    </svg>
  );
}
