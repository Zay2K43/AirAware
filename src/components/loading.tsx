import { Card } from "./card";
import styles from "./loading.module.css";

/** Gray shapes where the questions will appear, so the page doesn't jump. */
export function Loading() {
  return (
    <div aria-hidden="true" data-loading>
      <Card>
        <div className={styles.shapes}>
          <span className={styles.title} />
          <span />
          <span />
          <span />
        </div>
      </Card>
    </div>
  );
}
