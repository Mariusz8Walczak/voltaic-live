import { useMemo, useState } from "react";
import { formatMoney, type Image, type Product, type Variant } from "@ecomm/storefront-kit";
import { overridable, useStorefront } from "../context/StorefrontContext.js";
import { Badges } from "./Badges.js";
import { QuantityInput } from "./CartDrawer.js";
import { Icon } from "./Icon.js";
import { Price } from "./Price.js";
import { Rating } from "./Rating.js";
import ui from "./ui.module.css";
import styles from "./ProductDetail.module.css";

export function ProductGallery({ images, name }: { images: Image[]; name: string }) {
  const [active, setActive] = useState(0);
  const main = images[active] ?? images[0];
  if (!main) return null;
  return (
    <div className={styles.gallery}>
      <div className={styles.mainImage}>
        <img src={main.src} alt={main.alt || name} width={main.width} height={main.height} fetchPriority="high" loading="eager" />
      </div>
      {images.length > 1 ? (
        <ul className={styles.thumbs} aria-label={name}>
          {images.map((img, i) => (
            <li key={img.src}>
              <button type="button" onClick={() => setActive(i)} aria-pressed={i === active} aria-label={img.alt || `${name} ${i + 1}`} className={styles.thumb}>
                <img src={img.src} alt="" width={120} height={150} loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function pickVariant(product: Product, selected: Record<string, string>): Variant | undefined {
  return product.variants.find((v) => product.options.every((o) => v.options[o.code] === selected[o.code]));
}

function ProductInfoImpl({ product }: { product: Product }) {
  const { t, locale, cartActions, cartBusy, setCartDrawerOpen, productUsps } = useStorefront();
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0]!;
  const [selected, setSelected] = useState<Record<string, string>>(firstAvailable.options);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const variant = useMemo(() => pickVariant(product, selected), [product, selected]);

  const isAvailable = (code: string, value: string) =>
    product.variants.some((v) => v.inStock && v.options[code] === value && product.options.every((o) => o.code === code || v.options[o.code] === selected[o.code]));

  const add = async () => {
    if (!variant || !variant.inStock) return;
    await cartActions.add(variant.id, qty);
    setAdded(true);
    setCartDrawerOpen(true);
  };

  return (
    <div className={styles.info}>
      <Badges badges={product.badges} />
      <h1 className={styles.title}>{product.name}</h1>
      {product.rating ? <Rating average={product.rating.average} count={product.rating.count} /> : null}
      {variant ? <Price price={variant.price} compareAt={variant.compareAtPrice} lowest30d={variant.lowestPrice30d} size="lg" showOmnibus /> : null}
      {variant?.deposit ? <p className={styles.deposit}>{t("price.deposit", { amount: formatMoney(variant.deposit, locale) })}</p> : null}
      {variant?.unitPrice ? <p className={styles.deposit}>{t("price.unit", { price: formatMoney(variant.unitPrice.price, locale), unit: variant.unitPrice.unit })}</p> : null}
      <p className={styles.summary}>{product.summary}</p>

      {product.options.map((o) => (
        <fieldset key={o.code} className={styles.option}>
          <legend>
            {o.label}: <strong>{o.values.find((v) => v.value === selected[o.code])?.label}</strong>
          </legend>
          <div className={o.display === "swatch" ? styles.swatches : styles.buttons}>
            {o.values.map((v) => {
              const checked = selected[o.code] === v.value;
              const available = isAvailable(o.code, v.value);
              return (
                <label key={v.value} className={`${styles.choice} ${checked ? styles.checked : ""} ${available ? "" : styles.unavailable}`} title={v.label}>
                  <input
                    type="radio"
                    name={`opt-${o.code}`}
                    value={v.value}
                    checked={checked}
                    onChange={() => setSelected((s) => ({ ...s, [o.code]: v.value }))}
                    className="visually-hidden"
                  />
                  {o.display === "swatch" ? <span className={styles.swatch} style={{ background: v.swatch }} aria-hidden="true" /> : null}
                  <span className={o.display === "swatch" ? "visually-hidden" : undefined}>{v.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <p className={styles.stock}>
        {variant?.inStock ? (
          variant.leadTimeDays ? (
            <><Icon name="leaf" size={18} /> {t("product.leadTime", { days: variant.leadTimeDays })}</>
          ) : (
            <><span className={styles.dot} /> {t("product.inStock")}</>
          )
        ) : (
          t("product.outOfStock")
        )}
      </p>

      <div className={styles.buy}>
        <QuantityInput value={qty} onChange={setQty} label={t("product.quantity")} disabled={cartBusy} />
        <button type="button" className={`${ui.button} ${styles.addButton}`} onClick={() => void add()} disabled={!variant?.inStock || cartBusy}>
          {variant?.inStock ? t("product.addToCart") : t("product.outOfStock")}
        </button>
      </div>
      <p className="visually-hidden" aria-live="polite">{added ? t("product.added") : ""}</p>

      {productUsps.length > 0 ? (
        <ul className={styles.usp}>
          {productUsps.map((u) => <li key={u.text}><Icon name={u.icon} size={20} /> {u.text}</li>)}
        </ul>
      ) : null}

      {/* Sticky add-to-cart bar on mobile */}
      <div className={styles.stickyBar}>
        <span className={styles.stickyName}>{product.name}</span>
        <button type="button" className={ui.button} onClick={() => void add()} disabled={!variant?.inStock || cartBusy}>
          {t("product.addToCart")}
        </button>
      </div>
    </div>
  );
}

export const ProductInfo = overridable("ProductInfo", ProductInfoImpl);

export function ProductTabs({ product }: { product: Product }) {
  const { t } = useStorefront();
  return (
    <div className={styles.tabs}>
      <details open>
        <summary>{t("product.description")}</summary>
        <p>{product.description}</p>
      </details>
      {product.foodInfo ? <FoodInformation info={product.foodInfo} /> : null}
      {product.specs.length > 0 ? (
        <details open>
          <summary>{t("product.specs")}</summary>
          <dl className={styles.specs}>
            {product.specs.map((s) => (
              <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
            ))}
          </dl>
        </details>
      ) : null}
      <details>
        <summary>{t("product.shipping")}</summary>
        <p>{t("product.shippingBody")}</p>
      </details>
    </div>
  );
}

/** Mandatory food information (EU 1169/2011), visible before purchase - C16. Allergens are emphasised. */
function FoodInformation({ info }: { info: NonNullable<Product["foodInfo"]> }) {
  const { t } = useStorefront();
  const emphasise = (text: string) => {
    if (info.allergens.length === 0) return text;
    const re = new RegExp(`(${info.allergens.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
    return text.split(re).map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
  };
  return (
    <details open>
      <summary>{t("product.food")}</summary>
      <dl className={styles.specs}>
        <div><dt>{t("product.ingredients")}</dt><dd>{emphasise(info.ingredients)}</dd></div>
        {info.allergens.length > 0 ? <div><dt>{t("product.allergens")}</dt><dd>{info.allergens.join(", ")}</dd></div> : null}
        <div><dt>{t("product.netQuantity")}</dt><dd>{info.netQuantity}</dd></div>
        <div><dt>{t("product.storage")}</dt><dd>{info.storage}</dd></div>
        <div><dt>{t("product.producer")}</dt><dd>{info.producer}</dd></div>
      </dl>
      <table className={styles.nutrition}>
        <caption>{t("product.nutrition", { basis: info.nutritionBasis })}</caption>
        <tbody>
          {info.nutrition.map((n) => (
            <tr key={n.label} className={isSubRow(n.label) ? styles.sub : undefined}><th scope="row">{n.label}</th><td>{n.value}</td></tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Nutrition sub-rows ("w tym cukry" / "of which sugars", "incl. added sugars") are indented. */
function isSubRow(label: string): boolean {
  return label.startsWith("w tym") || label.startsWith("of which") || label.startsWith("incl.");
}

/** JSON-LD Product (FR-011-10). */
export function productJsonLd(product: Product, url: string) {
  const prices = product.variants.map((v) => v.price.amount);
  const currency = product.variants[0]?.price.currency ?? "PLN";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.summary,
    sku: product.variants[0]?.sku,
    url,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: currency,
      lowPrice: (Math.min(...prices) / 100).toFixed(2),
      highPrice: (Math.max(...prices) / 100).toFixed(2),
      offerCount: product.variants.length,
      availability: product.variants.some((v) => v.inStock) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(product.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating.average, reviewCount: product.rating.count } } : {}),
  };
}
