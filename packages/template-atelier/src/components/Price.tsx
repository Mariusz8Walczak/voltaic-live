import { discountPercent, formatMoney, type Money } from "@ecomm/storefront-kit";
import { useStorefront } from "../context/StorefrontContext.js";
import styles from "./Price.module.css";

export interface PriceProps {
  price: Money;
  compareAt?: Money | undefined;
  lowest30d?: Money | undefined;
  from?: boolean;
  size?: "sm" | "md" | "lg";
  showOmnibus?: boolean;
}

/** Price with sale price and the Omnibus "lowest price in 30 days" note (PL/EU law). */
export function Price({ price, compareAt, lowest30d, from, size = "md", showOmnibus = false }: PriceProps) {
  const { locale, t } = useStorefront();
  const pct = discountPercent(price, compareAt);
  return (
    <div className={`${styles.price} ${styles[size]}`}>
      <span className={pct ? styles.sale : undefined}>
        {from ? <span className={styles.from}>{t("price.from")} </span> : null}
        {formatMoney(price, locale)}
      </span>
      {pct && compareAt ? (
        <>
          <s className={styles.compare}>{formatMoney(compareAt, locale)}</s>
          <span className={styles.pct}>−{pct}%</span>
        </>
      ) : null}
      {showOmnibus && pct && lowest30d ? (
        <p className={styles.omnibus}>{t("price.lowest30d", { price: formatMoney(lowest30d, locale) })}</p>
      ) : null}
    </div>
  );
}
