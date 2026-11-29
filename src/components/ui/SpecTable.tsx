import type { Spec } from "@/content/product";
import styles from "./SpecTable.module.css";

type SpecTableProps = {
  title: string;
  specs: readonly Spec[];
  tone?: "light" | "dark";
  /** Number of columns from tablet width up. */
  columns?: 1 | 2;
  className?: string;
};

/** Technical specification sheet: hairline rows, label beside value. */
export function SpecTable({ title, specs, tone = "light", columns = 2, className }: SpecTableProps) {
  return (
    <div className={[styles.sheet, styles[tone], className].filter(Boolean).join(" ")}>
      <h3 className={styles.title}>{title}</h3>
      <dl className={styles.list} data-columns={columns}>
        {specs.map((spec) => (
          <div key={spec.label} className={styles.row}>
            <dt className={styles.label}>{spec.label}</dt>
            <dd className={`${styles.value} numeric`}>
              {spec.value}
              {spec.note ? <span className={styles.note}>{spec.note}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
