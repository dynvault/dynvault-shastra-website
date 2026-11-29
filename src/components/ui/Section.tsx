import styles from "./Section.module.css";

/** Section environments (see --env-* in globals.css). */
export type SectionTone = "light" | "mist" | "dawn" | "emerald" | "horizon";

const DARK_TONES: ReadonlySet<SectionTone> = new Set(["emerald", "horizon"]);

type SectionProps = {
  id: string;
  tone?: SectionTone;
  /** Slides over the previous section with rounded top corners. */
  sheet?: boolean;
  className?: string;
  /** Wrap children in the page container (default true). */
  contained?: boolean;
  children: React.ReactNode;
};

/** Page section landmark. Its heading must use `headingId(id)`. */
export function Section({ id, tone = "light", sheet = false, className, contained = true, children }: SectionProps) {
  const dark = DARK_TONES.has(tone);
  const classes = [styles.section, styles[tone], dark && styles.dark, sheet && styles.sheet, className]
    .filter(Boolean)
    .join(" ");
  return (
    <section
      id={id}
      aria-labelledby={headingId(id)}
      className={classes}
      data-tone={dark ? "emerald" : undefined}
    >
      {contained ? <div className="container">{children}</div> : children}
    </section>
  );
}

export function headingId(sectionId: string) {
  return `${sectionId}-title`;
}

type SectionHeadingProps = {
  sectionId: string;
  eyebrow: string;
  /** Lines of the heading; lines after the first are set in the accent tone. */
  title: readonly string[];
  lead?: string;
  align?: "start" | "center";
  className?: string;
};

export function SectionHeading({ sectionId, eyebrow, title, lead, align = "start", className }: SectionHeadingProps) {
  const [first, ...rest] = title;
  return (
    <header
      className={[styles.heading, align === "center" && styles.center, className].filter(Boolean).join(" ")}
      data-reveal-stagger=""
    >
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 id={headingId(sectionId)} className={styles.title}>
        {first}
        {rest.map((line) => (
          <span key={line} className={styles.titleAccent}>
            {" "}
            {line}
          </span>
        ))}
      </h2>
      {lead ? <p className={styles.lead}>{lead}</p> : null}
    </header>
  );
}
