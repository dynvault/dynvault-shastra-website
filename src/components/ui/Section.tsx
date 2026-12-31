import styles from "./Section.module.css";

/**
 * Section grounds. White is the default; `sky` is the hero's blue; `mist` an
 * eased fall from white into the palest blue; `ink` marks the dark chapters
 * (Problem, App), where the text tokens turn light.
 */
export type SectionTone = "light" | "sky" | "mist" | "ink";

type SectionProps = {
  id: string;
  tone?: SectionTone;
  /** Slides over the previous section with rounded top corners (v2). */
  sheet?: boolean;
  className?: string;
  /** Wrap children in the page container (default true). */
  contained?: boolean;
  children: React.ReactNode;
};

/** Page section landmark. Its heading must use `headingId(id)`. */
export function Section({ id, tone = "light", sheet = false, className, contained = true, children }: SectionProps) {
  const classes = [styles.section, styles[tone], sheet && styles.sheet, className]
    .filter(Boolean)
    .join(" ");
  return (
    <section
      id={id}
      aria-labelledby={headingId(id)}
      className={classes}
      data-ground={tone}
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
  /** Lines of the heading; lines after the first are set in the accent tone. */
  title: readonly string[];
  lead?: string;
  className?: string;
};

export function SectionHeading({ sectionId, title, lead, className }: SectionHeadingProps) {
  const [first, ...rest] = title;
  return (
    <header className={[styles.heading, className].filter(Boolean).join(" ")} data-reveal-stagger="">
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
