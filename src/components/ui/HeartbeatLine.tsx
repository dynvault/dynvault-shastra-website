type HeartbeatLineProps = { className?: string };

/** Decorative ECG-style trace, echoing the "heartbeat" brand line. */
export function HeartbeatLine({ className }: HeartbeatLineProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 160 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
    >
      <path
        d="M0 16h58l6-10 8 22 7-26 6 14h71"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx="156" cy="16" r="4" fill="var(--color-tangerine)" />
    </svg>
  );
}
