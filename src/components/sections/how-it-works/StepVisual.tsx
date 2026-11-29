import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import { media } from "@/content/media";
import styles from "./HowItWorks.module.css";

type Alert = { app: string; title: string; detail: string; triggers: readonly string[] };

/** Visual for step `index`: tracker render, gateway render, or example alert. */
export function StepVisual({ index, alert }: { index: number; alert: Alert }) {
  if (index === 0 || index === 1) {
    const image = index === 0 ? media.trackerHero : media.gatewayTower;
    return (
      <div className={styles.visualImage}>
        <Image src={image.src} alt={image.alt} fill sizes="(min-width: 900px) 30rem, 80vw" />
      </div>
    );
  }

  return (
    <div className={styles.phone}>
      <div className={styles.phoneScreen}>
        <p className={styles.phoneCaption}>Example alert</p>
        <div className={styles.alert}>
          <span className={styles.alertIcon}>
            <Icon name="bell" size={18} />
          </span>
          <span className={styles.alertBody}>
            <span className={styles.alertApp}>{alert.app}</span>
            <span className={styles.alertTitle}>{alert.title}</span>
            <span className={styles.alertDetail}>{alert.detail}</span>
          </span>
        </div>
        <p className={styles.phoneCaption}>Alerts on</p>
        <ul role="list" className={styles.triggers}>
          {alert.triggers.map((trigger) => (
            <li key={trigger}>{trigger}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
