import type { ProductBadge } from "@ecomm/storefront-kit";
import { useStorefront } from "../context/StorefrontContext.js";
import styles from "./Badges.module.css";

export function Badges({ badges }: { badges: ProductBadge[] }) {
  const { t } = useStorefront();
  if (badges.length === 0) return null;
  return (
    <ul className={styles.badges}>
      {badges.map((b) => (
        <li key={b} className={`${styles.badge} ${styles[b] ?? ""}`}>
          {t(`badge.${b}`)}
        </li>
      ))}
    </ul>
  );
}
