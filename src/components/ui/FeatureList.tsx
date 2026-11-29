import type { Feature } from "@/content/product";
import { Icon } from "./Icon";
import styles from "./FeatureList.module.css";

type FeatureListProps = {
  features: readonly Feature[];
  layout?: "stack" | "grid";
  /** "dark" for use on emerald sections. */
  tone?: "light" | "dark";
  className?: string;
};

export function FeatureList({ features, layout = "stack", tone = "light", className }: FeatureListProps) {
  return (
    <ul
      role="list"
      className={[styles.list, styles[layout], tone === "dark" && styles.dark, className].filter(Boolean).join(" ")}
      data-reveal-stagger=""
    >
      {features.map((feature) => (
        <li key={feature.title} className={styles.item}>
          <span className={styles.icon}>
            <Icon name={feature.icon} size={22} />
          </span>
          <div>
            <h3 className={styles.title}>{feature.title}</h3>
            <p className={styles.text}>{feature.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
