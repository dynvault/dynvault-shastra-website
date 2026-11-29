import styles from "./Section.module.css";

/**
 * Section grounds. White is the default; `muted` is a faint emerald tint for
 * rhythm; `emerald` is reserved for the few deliberate brand chapters.
 */
export type SectionTone = "light" | "muted" | "emerald";

type SectionProps = {
  id: string;
  tone?: SectionTone;
  className?: string;
  /** Wrap children in the page container (default true). */
  contained?: boolean;
  children: React.ReactNode;
};

/** Page section landmark. Its heading must use `headingId(id)`. */
export function Section({ id, tone = "light", className, contained = true, children }: SectionProps) {
  const dark = tone === "emerald";
  const classes = [styles.section, styles[tone], dark && styles.dark, className].filter(Boolean).join(" ");
  return (
    <section
      id={id}
      aria-labelledby={headingId(id)}
      className={classes}
      data-tone={dark ? "emerald" : undefined}
      data-chapter={dark ? "" : undefined}
    >
      {contained ? <div className="container">{children}</div> : children}
    </section>
  );
}

export function headingId(sectionId: string) {
  return `${sectionId}-title`;
}

type ChapterLabelProps = {
  /** Chapter number, e.g. "02". */
  index: string;
  children: React.ReactNode;
  className?: string;
};

/** Small editorial chapter marker: number, hairline, name. */
export function ChapterLabel({ index, children, className }: ChapterLabelProps) {
  return (
    <p className={[styles.chapter, className].filter(Boolean).join(" ")}>
      <span className={`${styles.chapterIndex} numeric`}>{index}</span>
      <span className={styles.chapterRule} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

type SectionHeadingProps = {
  sectionId: string;
  index: string;
  eyebrow: string;
  /** Lines of the heading; lines after the first are set in the accent tone. */
  title: readonly string[];
  lead?: string;
  className?: string;
};

export function SectionHeading({ sectionId, index, eyebrow, title, lead, className }: SectionHeadingProps) {
  const [first, ...rest] = title;
  return (
    <header className={[styles.heading, className].filter(Boolean).join(" ")} data-reveal-stagger="">
      <ChapterLabel index={index}>{eyebrow}</ChapterLabel>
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
