import { useStorefront } from "../context/StorefrontContext.js";
import styles from "./Rating.module.css";

export function Rating({ average, count, compact }: { average: number; count: number; compact?: boolean }) {
  const { capabilities, t, locale } = useStorefront();
  if (!capabilities.reviews) return null;
  const pct = `${Math.max(0, Math.min(5, average)) * 20}%`;
  const label = `${average.toLocaleString(locale)} / 5`;
  return (
    <div className={styles.rating}>
      <span className={styles.stars} style={{ ["--fill" as string]: pct }} role="img" aria-label={label} />
      <span className={styles.count}>{compact ? `(${count})` : t("product.reviews", { count })}</span>
    </div>
  );
}
