import styles from "./ButtonLink.module.css";

type ButtonLinkProps = {
  href: string;
  children: React.ReactNode;
  /**
   * primary: the single key action (tangerine).
   * secondary: solid emerald, for light grounds.
   * outline-on-dark: a hairline-outlined secondary action on emerald (hero).
   * text / text-on-dark: an understated link with an arrow.
   */
  variant?: "primary" | "secondary" | "outline-on-dark" | "text" | "text-on-dark";
  /** Arrow direction; "down" for in-page anchors to a later section. */
  arrow?: "right" | "down" | "none";
  className?: string;
};

export function ButtonLink({ href, children, variant = "primary", arrow = "right", className }: ButtonLinkProps) {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(" ");
  return (
    <a className={classes} href={href}>
      <span>{children}</span>
      {arrow === "none" ? null : (
        <svg
          className={styles.arrow}
          data-direction={arrow}
          viewBox="0 0 16 16"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      )}
    </a>
  );
}
