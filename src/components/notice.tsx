import { InfoIcon } from "./icons";
import styles from "./notice.module.css";

/** Missing or old data. Calm, with a heading and an icon, not only a color. */
export function Notice({ heading, children }: { heading: string; children?: React.ReactNode }) {
  return (
    <div className={styles.notice}>
      <InfoIcon className={styles.icon} />
      <div>
        <h2 className={styles.heading}>{heading}</h2>
        {children}
      </div>
    </div>
  );
}
