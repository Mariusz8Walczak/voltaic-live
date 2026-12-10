import { useEffect, useRef } from "react";
import { formatMoney, type Cart } from "@ecomm/storefront-kit";
import { overridable, useStorefront } from "../context/StorefrontContext.js";
import { Icon } from "./Icon.js";
import ui from "./ui.module.css";
import styles from "./CartDrawer.module.css";

export function FreeShippingBar({ cart }: { cart: Cart }) {
  const { t, locale } = useStorefront();
  const threshold = cart.freeShippingThreshold;
  if (!threshold || cart.itemCount === 0) return null;
  const left = Math.max(0, threshold.amount - cart.subtotal.amount);
  const pct = Math.min(100, Math.round((cart.subtotal.amount / threshold.amount) * 100));
  return (
    <div className={styles.freeShip}>
      <p>
        <Icon name="truck" size={18} />{" "}
        {left > 0 ? t("cart.freeShippingLeft", { amount: formatMoney({ amount: left, currency: cart.subtotal.currency }, locale) }) : t("cart.freeShippingReached")}
      </p>
      <div className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className={styles.bar} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/**
 * "Go to checkout": our checkout route (urls.checkout) for headless platforms; for hosted checkout (Shopify) a plain link straight
 * to the platform's checkout page (`cart.checkoutUrl`), so the click needs no round trip through our server.
 */
export function CheckoutButton({ cart, onClick }: { cart: Cart; onClick?: () => void }) {
  const { t, Link, urls, capabilities } = useStorefront();
  const className = `${ui.button} ${ui.buttonBlock}`;
  if (capabilities.checkout === "hosted" && cart.checkoutUrl) {
    return <a href={cart.checkoutUrl} className={className} onClick={onClick}>{t("cart.checkout")}</a>;
  }
  return <Link to={urls.checkout} className={className} onClick={onClick}>{t("cart.checkout")}</Link>;
}

/** Notes under the cart total: net prices (tax added in checkout) and where shipping/payment are chosen (hosted). */
export function CheckoutNotes() {
  const { t, capabilities } = useStorefront();
  const notes: string[] = [];
  if (capabilities.pricesIncludeTax === false) notes.push(t("cart.taxAtCheckout"));
  if (capabilities.checkout === "hosted") notes.push(t("cart.hostedCheckoutNote"));
  if (notes.length === 0) return null;
  return <>{notes.map((n) => <p key={n} className={styles.note}>{n}</p>)}</>;
}

export function QuantityInput({ value, onChange, label, disabled }: { value: number; onChange: (n: number) => void; label: string; disabled?: boolean }) {
  return (
    <div className={styles.qty}>
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} aria-label={`${label} −`} disabled={disabled || value <= 1}>−</button>
      <input
        type="number"
        min={1}
        inputMode="numeric"
        value={value}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => {
          const n = Number.parseInt(e.target.value, 10);
          if (Number.isFinite(n) && n > 0) onChange(n);
        }}
      />
      <button type="button" onClick={() => onChange(value + 1)} aria-label={`${label} +`} disabled={disabled}>+</button>
    </div>
  );
}

export function CartLines({ cart }: { cart: Cart }) {
  const { t, locale, Link, urls, cartActions, cartBusy, setCartDrawerOpen } = useStorefront();
  return (
    <ul className={styles.lines}>
      {cart.lines.map((l) => (
        <li key={l.id} className={styles.line}>
          {l.image ? <img src={l.image.src} alt="" width={80} height={100} loading="lazy" className={styles.thumb} /> : <div className={styles.thumb} />}
          <div className={styles.lineBody}>
            <Link to={urls.product(l.slug)} className={styles.lineName} onClick={() => setCartDrawerOpen(false)}>{l.name}</Link>
            {l.optionsLabel ? <p className={styles.lineOpts}>{l.optionsLabel}</p> : null}
            <div className={styles.lineRow}>
              <QuantityInput value={l.quantity} label={`${t("product.quantity")}: ${l.name}`} disabled={cartBusy} onChange={(n) => void cartActions.update(l.id, n)} />
              <strong>{formatMoney(l.total, locale)}</strong>
            </div>
            <button type="button" className={styles.remove} onClick={() => void cartActions.remove(l.id)} disabled={cartBusy}>
              {t("cart.remove")}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function CartDrawerImpl() {
  const { cart, cartDrawerOpen, setCartDrawerOpen, t, locale, Link, urls } = useStorefront();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!cartDrawerOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCartDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [cartDrawerOpen, setCartDrawerOpen]);
  if (!cartDrawerOpen) return null;
  const close = () => setCartDrawerOpen(false);
  return (
    <div className={styles.root}>
      <div className={styles.overlay} onClick={close} />
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-label={t("cart.title")}>
        <div className={styles.head}>
          <h2>{t("cart.title")} {cart?.itemCount ? `(${cart.itemCount})` : ""}</h2>
          <button ref={closeRef} type="button" className={ui.iconButton} onClick={close} aria-label={t("header.close")}>
            <Icon name="close" />
          </button>
        </div>
        {!cart || cart.lines.length === 0 ? (
          <div className={styles.empty}>
            <p>{t("cart.empty")}</p>
            <button type="button" className={ui.buttonGhost} onClick={close}>{t("cart.continue")}</button>
          </div>
        ) : (
          <>
            <FreeShippingBar cart={cart} />
            <div className={styles.scroll}><CartLines cart={cart} /></div>
            <div className={styles.foot}>
              <div className={styles.sumRow}><span>{t("cart.subtotal")}</span><strong>{formatMoney(cart.subtotal, locale)}</strong></div>
              <CheckoutNotes />
              <CheckoutButton cart={cart} onClick={close} />
              <Link to={urls.cart} className={`${ui.buttonGhost} ${ui.buttonBlock}`} onClick={close}>{t("cart.viewCart")}</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

export const CartDrawer = overridable("CartDrawer", CartDrawerImpl);
