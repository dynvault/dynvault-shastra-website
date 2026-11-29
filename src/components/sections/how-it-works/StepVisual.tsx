import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import { media } from "@/content/media";
import styles from "./HowItWorks.module.css";

type Alert = { app: string; title: string; detail: string; triggers: readonly string[] };

/** Visual for step `index`: tracker render, gateway render, or the deck's example alert. */
export function StepVisual({ index, alert }: { index: number; alert: Alert }) {
  if (index === 0 || index === 1) {
    const image = index === 0 ? media.trackerHero : media.gatewayTower;
    return (
      <div className={styles.render}>
        <Image src={image.src} alt={image.alt} fill sizes="(min-width: 960px) 16rem, 6rem" />
      </div>
    );
  }

  return (
    <figure className={styles.phone}>
      <div className={styles.phoneScreen}>
        <div className={styles.alert}>
          <span className={styles.alertIcon}>
            <Icon name="bell" size={16} />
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
      <figcaption className="visually-hidden">Example alert, as illustrated in the SHASTRA deck.</figcaption>
    </figure>
  );
}
