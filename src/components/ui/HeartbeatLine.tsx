import styles from "./HeartbeatLine.module.css";

type HeartbeatLineProps = {
  className?: string;
  /** Adds the brand signature: a soft light that travels along the trace. */
  animated?: boolean;
};

const TRACE = "M0 16h58l6-10 8 22 7-26 6 14h71";

/**
 * The SHASTRA heartbeat trace. Decorative only. When animated, a soft
 * emerald light travels the line every few seconds and the tangerine end
 * point gives one gentle beat as it arrives (static under reduced motion).
 */
export function HeartbeatLine({ className, animated = false }: HeartbeatLineProps) {
  return (
    <svg
      className={[styles.root, animated && styles.animated, className].filter(Boolean).join(" ")}
      viewBox="0 0 160 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
      overflow="visible"
    >
      <path className={styles.base} d={TRACE} vectorEffect="non-scaling-stroke" />
      {animated ? (
        <>
          <path className={styles.halo} d={TRACE} pathLength={1} vectorEffect="non-scaling-stroke" />
          <path className={styles.light} d={TRACE} pathLength={1} vectorEffect="non-scaling-stroke" />
        </>
      ) : null}
      <circle className={styles.dot} cx="156" cy="16" r="4" />
    </svg>
  );
}
