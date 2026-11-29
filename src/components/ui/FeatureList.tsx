import type { Feature } from "@/content/product";
import { Icon } from "./Icon";
import styles from "./FeatureList.module.css";

type FeatureListProps = {
  features: readonly Feature[];
  layout?: "stack" | "grid";
  className?: string;
};

/** Icon tiles with a title and a line of text (v2 customer value). */
export function FeatureList({ features, layout = "stack", className }: FeatureListProps) {
  return (
    <ul role="list" className={[styles.list, styles[layout], className].filter(Boolean).join(" ")} data-reveal-stagger="">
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
