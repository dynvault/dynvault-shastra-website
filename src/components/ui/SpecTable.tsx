import type { Spec } from "@/content/product";
import styles from "./SpecTable.module.css";

type SpecTableProps = {
  title: string;
  specs: readonly Spec[];
  tone?: "light" | "emerald";
};

export function SpecTable({ title, specs, tone = "emerald" }: SpecTableProps) {
  return (
    <div className={`${styles.panel} ${styles[tone]}`}>
      <h3 className={styles.title}>{title}</h3>
      <dl className={styles.list}>
        {specs.map((spec) => (
          <div key={spec.label} className={styles.row}>
            <dt className={styles.label}>{spec.label}</dt>
            <dd className={styles.value}>
              {spec.value}
              {spec.note ? <span className={styles.note}>({spec.note})</span> : null}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
