import styles from "./expandable.module.css";

/** A built-in details/summary element: opens in one tap, works without scripts. */
export function Expandable({ summary, children }: { summary: string; children: React.ReactNode }) {
  return (
    <details className={styles.expandable}>
      <summary className={styles.summary}>{summary}</summary>
      <div className={styles.content}>{children}</div>
    </details>
  );
}
