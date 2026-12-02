import Image from "next/image";
import type { Media } from "@/content/media";
import styles from "./DeviceFrame.module.css";

type DeviceFrameProps = {
  screen: Media;
  sizes: string;
  className?: string;
  /** Drawn over the screen (highlights); decorative, aria-hidden by the caller. */
  children?: React.ReactNode;
  priority?: boolean;
};

/**
 * A premium phone body for app screens: a dark emerald-titanium edge, a thin
 * inner bezel, the island, side buttons and a soft cast shadow. Built in CSS
 * and sized with container units, so it stays in proportion at any width.
 * The screen is the app's own design, shown as it is.
 */
export function DeviceFrame({ screen, sizes, className, children, priority = false }: DeviceFrameProps) {
  return (
    <div className={[styles.device, className].filter(Boolean).join(" ")}>
      <div className={styles.body}>
        <div className={styles.screen}>
          <Image
            src={screen.src}
            width={screen.width}
            height={screen.height}
            alt={screen.alt}
            sizes={sizes}
            className={styles.image}
            loading={priority ? "eager" : "lazy"}
          />
          {children}
          <span className={styles.island} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
