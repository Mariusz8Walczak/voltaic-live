import { formatMoney, type ProductSummary } from "@ecomm/storefront-kit";
import { overridable, useStorefront } from "../context/StorefrontContext.js";
import { Badges } from "./Badges.js";
import { Icon } from "./Icon.js";
import { Price } from "./Price.js";
import { Rating } from "./Rating.js";
import styles from "./ProductCard.module.css";

export type ProductCardVariant = "classic" | "editorial" | "compact";

export interface ProductCardProps {
  product: ProductSummary;
  variant?: ProductCardVariant;
  /** Above-the-fold cards load eagerly (LCP). */
  priority?: boolean;
}

function ProductCardImpl({ product, variant = "classic", priority = false }: ProductCardProps) {
  const { Link, urls, capabilities, t, cartActions, cartBusy, locale } = useStorefront();
  const [first, second] = product.images;
  const href = urls.product(product.slug);
  return (
    <article className={`${styles.card} ${styles[variant]}`}>
      <div className={styles.media}>
        <Link to={href} className={styles.mediaLink} aria-label={product.name}>
          {first ? (
            <img
              src={first.src}
              alt={first.alt}
              width={first.width}
              height={first.height}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : undefined}
              className={styles.img}
            />
          ) : null}
          {second && variant !== "compact" ? (
            <img src={second.src} alt="" width={second.width} height={second.height} loading="lazy" className={styles.hoverImg} aria-hidden="true" />
          ) : null}
        </Link>
        <div className={styles.badges}>
          <Badges badges={product.badges.filter((b) => b !== "made-to-order")} />
        </div>
        {capabilities.wishlist ? (
          <button type="button" className={styles.wish} aria-label={`${t("header.wishlist")}: ${product.name}`}>
            <Icon name="heart" size={20} />
          </button>
        ) : null}
      </div>
      <div className={styles.body}>
        {product.subtitle ? <p className={styles.subtitle}>{product.subtitle}</p> : null}
        <h3 className={styles.title}>
          <Link to={href}>{product.name}</Link>
        </h3>
        {product.swatches.length > 0 && variant !== "compact" ? (
          <ul className={styles.swatches} aria-label={product.swatches.map((s) => s.label).join(", ")}>
            {product.swatches.slice(0, 5).map((s) => (
              <li key={s.value} className={styles.swatch} style={{ background: s.swatch }} title={s.label} />
            ))}
          </ul>
        ) : null}
        <Price price={product.price} compareAt={product.compareAtPrice} from={false} size="sm" />
        {product.unitPrice ? (
          <p className={styles.unit}>{t("price.unit", { price: formatMoney(product.unitPrice.price, locale), unit: product.unitPrice.unit })}</p>
        ) : null}
        {product.rating && variant === "classic" ? <Rating average={product.rating.average} count={product.rating.count} compact /> : null}
        {!product.inStock ? <p className={styles.oos}>{t("product.outOfStock")}</p> : null}
        {product.quickAddVariantId && variant === "compact" ? (
          <button
            type="button"
            className={styles.quickAdd}
            disabled={cartBusy}
            onClick={() => void cartActions.add(product.quickAddVariantId!, 1)}
            aria-label={`${t("product.addToCart")}: ${product.name}`}
          >
            <Icon name="bag" size={16} /> {t("product.quickAdd")}
          </button>
        ) : null}
      </div>
    </article>
  );
}

export const ProductCard = overridable("ProductCard", ProductCardImpl);

export function ProductGrid({ products, variant, columns, priorityCount = 0 }: {
  products: ProductSummary[];
  variant?: ProductCardVariant;
  columns?: number;
  priorityCount?: number;
}) {
  return (
    <ul className={styles.grid} style={columns ? { ["--grid-columns" as string]: columns } : undefined}>
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} variant={variant ?? "classic"} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
