import styles from "./category-badge.module.css";

export const categories = ["good", "moderate", "usg", "unhealthy", "veryUnhealthy", "hazardous"] as const;
export type Category = (typeof categories)[number];

/** An official air quality category. Text is never placed on top of the category color. */
export function CategoryBadge({ category, label }: { category: Category; label: string }) {
  const level = categories.indexOf(category) + 1;
  return (
    <span className={styles.badge} data-category={category}>
      <span className={styles.swatch} aria-hidden="true" />
      <span className={styles.bar} aria-hidden="true">
        {categories.map((name, i) => (
          <span key={name} className={i < level ? styles.filled : styles.empty} />
        ))}
      </span>
      <span className={styles.name}>{label}</span>
    </span>
  );
}
