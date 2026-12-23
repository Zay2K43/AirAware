import styles from "./highlight-panel.module.css";

/** Holds the better time. */
export function HighlightPanel({ children }: { children: React.ReactNode }) {
  return <div className={styles.panel}>{children}</div>;
}
