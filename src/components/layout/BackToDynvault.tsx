import { site } from "@/content/site";
import styles from "./BackToDynvault.module.css";

/**
 * The page's last panel, one large link to the company site: Dynvault's sky
 * and its mark, whose blue key locks into place as the panel arrives.
 */
export function BackToDynvault() {
  return (
    <a className={styles.panel} href={site.dynvault.url}>
      <span className={`container ${styles.inner}`}>
        <span className={styles.words}>
          <span className={styles.lead}>The team behind SHASTRA</span>
          <span className={styles.title}>Back to Dynvault</span>
          <span className={styles.address}>
            {site.dynvault.label}
            <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
            </svg>
          </span>
        </span>

        {/* The Dynvault mark, as drawn on its own site (components/mark.tsx there). */}
        <svg className={styles.mark} viewBox="125 80 262 349" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M125 166A86 86 0 0 1 211 80L240 80A16 16 0 0 1 256 96L256 147L207 147A16 16 0 0 0 191 163L191 346A18 18 0 0 0 209 364L303 364A18 18 0 0 0 321 346L321 256L369 256A18 18 0 0 1 387 274L387 341A88 88 0 0 1 299 429L213 429A88 88 0 0 1 125 341Z"
          />
          <path className={styles.key} d="M256 147H307A14 14 0 0 1 321 161V256H312A56 56 0 0 1 256 200Z" />
        </svg>
      </span>
    </a>
  );
}
