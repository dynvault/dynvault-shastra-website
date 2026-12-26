import type { Spec } from "@/content/product";
import styles from "./SpecTable.module.css";

type SpecTableProps = {
  title: string;
  specs: readonly Spec[];
  tone?: "light" | "dark";
  /** Number of columns from tablet width up. */
  columns?: 1 | 2;
  /** Back to one column on wide screens, for a sheet set in a side column. */
  stackOnWide?: boolean;
  className?: string;
};

/** Technical specification sheet: hairline rows, label beside value. */
export function SpecTable({ title, specs, tone = "light", columns = 2, stackOnWide = false, className }: SpecTableProps) {
  return (
    <div className={[styles.sheet, styles[tone], className].filter(Boolean).join(" ")}>
      <h3 className={styles.title}>{title}</h3>
      <dl className={styles.list} data-columns={columns} data-stack-wide={stackOnWide || undefined}>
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
