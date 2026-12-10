import { useState, type FormEvent, type ReactNode } from "react";
import { formatMoney, type Cart, type Category, type CheckoutInput, type ContentPage as ContentPageData, type Facet, type PaymentMethod, type PickupPoint, type Product, type ProductPage, type ProductSummary, type ShippingMethod } from "@ecomm/storefront-kit";
import { useStorefront } from "../context/StorefrontContext.js";
import { Breadcrumbs } from "../components/Breadcrumbs.js";
import { CartDrawer, CartLines, CheckoutButton, CheckoutNotes, FreeShippingBar } from "../components/CartDrawer.js";
import { ConsentBanner } from "../components/ConsentBanner.js";
import { Footer } from "../components/Footer.js";
import { Header, MobileBottomNav, type HeaderProps } from "../components/Header.js";
import { FacetSidebar, ListingToolbar, Pagination, type HrefFor, type ListingState } from "../components/Listing.js";
import { PickupPointPicker } from "../components/PickupPointPicker.js";
import { ProductGrid, type ProductCardVariant } from "../components/ProductCard.js";
import { ProductGallery, ProductInfo, ProductTabs } from "../components/ProductDetail.js";
import { HomeSections } from "../sections/Sections.js";
import type { ResolvedSection } from "../sections/types.js";
import ui from "../components/ui.module.css";
import styles from "./Pages.module.css";

export function Layout({ header, children }: { header?: HeaderProps; children: ReactNode }) {
  const { t } = useStorefront();
  return (
    <>
      <a href="#main" className={styles.skip}>{t("common.skipToContent")}</a>
      <Header {...header} />
      <main id="main" className={styles.main}>{children}</main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
      <ConsentBanner />
    </>
  );
}

export function HomePage({ sections }: { sections: ResolvedSection[] }) {
  return <HomeSections sections={sections} />;
}

export interface CategoryPageProps {
  category: Category | null;
  title: string;
  page: ProductPage;
  facets: Facet[];
  state: ListingState;
  hrefFor: HrefFor;
  cardVariant?: ProductCardVariant;
}

export function CategoryPage({ category, title, page, facets, state, hrefFor, cardVariant }: CategoryPageProps) {
  const { t, urls } = useStorefront();
  return (
    <div className={ui.container}>
      <Breadcrumbs items={[{ label: t("nav.home"), href: urls.home }, { label: title }]} />
      <header className={styles.pageHead}>
        <h1>{title}</h1>
        {category?.description ? <p className={ui.muted}>{category.description}</p> : null}
      </header>
      <div className={styles.listing}>
        <FacetSidebar facets={facets} state={state} hrefFor={hrefFor} />
        <div>
          <ListingToolbar facets={facets} state={state} hrefFor={hrefFor} total={page.total} />
          {page.items.length === 0 ? <p>{t("listing.empty")}</p> : <ProductGrid products={page.items} variant={cardVariant ?? "classic"} columns={3} priorityCount={3} />}
          <Pagination page={page} hrefFor={hrefFor} />
        </div>
      </div>
    </div>
  );
}

export function ProductDetailPage({ product, category, related }: { product: Product; category: Category | null; related: ProductSummary[] }) {
  const { t, urls } = useStorefront();
  const crumbs = [{ label: t("nav.home"), href: urls.home }, ...(category ? [{ label: category.name, href: urls.category(category.slug) }] : []), { label: product.name }];
  return (
    <div className={ui.container}>
      <Breadcrumbs items={crumbs} />
      <div className={styles.pdp}>
        <ProductGallery images={product.images} name={product.name} />
        <div>
          <ProductInfo product={product} />
          <ProductTabs product={product} />
        </div>
      </div>
      {related.length > 0 ? (
        <section className={ui.section}>
          <div className={ui.sectionHead}><h2>{t("product.related")}</h2></div>
          <ProductGrid products={related} />
        </section>
      ) : null}
    </div>
  );
}

function Totals({ cart }: { cart: Cart }) {
  const { t, locale } = useStorefront();
  return (
    <dl className={styles.totals}>
      <div><dt>{t("cart.subtotal")}</dt><dd>{formatMoney(cart.subtotal, locale)}</dd></div>
      {cart.discount.amount > 0 ? <div><dt>{t("cart.discount")}</dt><dd>−{formatMoney(cart.discount, locale)}</dd></div> : null}
      {cart.deposits ? <div><dt>{t("cart.deposits")}</dt><dd>{formatMoney(cart.deposits, locale)}</dd></div> : null}
      {cart.shipping ? <div><dt>{t("cart.shipping")}</dt><dd>{formatMoney(cart.shipping, locale)}</dd></div> : null}
      <div className={styles.grand}><dt>{t("cart.total")}</dt><dd>{formatMoney(cart.total, locale)}</dd></div>
    </dl>
  );
}

export function CartPage() {
  const { cart, t, Link, urls, cartActions, capabilities, cartBusy } = useStorefront();
  const [code, setCode] = useState("");
  return (
    <div className={ui.container}>
      <header className={styles.pageHead}><h1>{t("cart.title")}</h1></header>
      {!cart || cart.lines.length === 0 ? (
        <div className={styles.empty}>
          <p>{t("cart.empty")}</p>
          <Link to={urls.home} className={ui.button}>{t("cart.continue")}</Link>
        </div>
      ) : (
        <div className={styles.cartLayout}>
          <div><CartLines cart={cart} /></div>
          <aside className={styles.summary}>
            <FreeShippingBar cart={cart} />
            {capabilities.coupons ? (
              <form className={styles.coupon} onSubmit={(e) => { e.preventDefault(); void cartActions.applyCoupon(code); }}>
                <label htmlFor="coupon" className="visually-hidden">{t("cart.coupon")}</label>
                <input id="coupon" className={ui.input} placeholder={t("cart.coupon")} value={code} onChange={(e) => setCode(e.target.value)} />
                <button type="submit" className={ui.buttonGhost} disabled={cartBusy || !code}>{t("cart.applyCoupon")}</button>
              </form>
            ) : null}
            <Totals cart={cart} />
            <CheckoutNotes />
            <CheckoutButton cart={cart} />
          </aside>
        </div>
      )}
    </div>
  );
}

export interface CheckoutPageProps {
  shippingMethods: ShippingMethod[];
  paymentMethods: PaymentMethod[];
  onSelectShipping(methodId: string): Promise<void>;
  onSubmit(input: CheckoutInput): Promise<void>;
  /** Parcel locker search for methods with `requiresPickupPoint` (CommerceClient.searchPickupPoints). */
  onSearchPickupPoints?(methodId: string, text: string): Promise<PickupPoint[]>;
  error?: string | null;
}

export function CheckoutPage({ shippingMethods, paymentMethods, onSelectShipping, onSubmit, onSearchPickupPoints, error }: CheckoutPageProps) {
  const { cart, t, locale, Link, urls } = useStorefront();
  const [shippingId, setShippingId] = useState<string>("");
  const [pickupPoint, setPickupPoint] = useState<PickupPoint | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [invoice, setInvoice] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!cart || cart.lines.length === 0) {
    return (
      <div className={ui.container}>
        <header className={styles.pageHead}><h1>{t("checkout.title")}</h1></header>
        <p>{t("cart.empty")}</p>
        <Link to={urls.home} className={ui.button}>{t("cart.continue")}</Link>
      </div>
    );
  }
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "");
    const needsPoint = shippingMethods.find((m) => m.id === s("shipping"))?.requiresPickupPoint === true;
    if (needsPoint && !pickupPoint) {
      setLocalError(t("checkout.pickupRequired"));
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      await onSubmit({
        email: s("email"), firstName: s("firstName"), lastName: s("lastName"), phone: s("phone"),
        address: { street: s("street"), postcode: s("postcode"), city: s("city"), country: countryOf(locale) },
        shippingMethodId: s("shipping"), paymentMethodId: s("payment"),
        ...(needsPoint && pickupPoint ? { pickupPointId: pickupPoint.id } : {}),
        consents: { terms: f.get("terms") === "on", marketing: f.get("marketing") === "on" },
        ...(invoice ? { invoice: { nip: s("nip"), companyName: s("company") } } : {}),
      });
    } finally {
      setBusy(false);
    }
  };
  const field = (name: string, label: string, type = "text", autoComplete?: string) => (
    <div className={ui.field}>
      <label htmlFor={`co-${name}`}>{label}</label>
      <input id={`co-${name}`} name={name} type={type} required className={ui.input} autoComplete={autoComplete} />
    </div>
  );
  return (
    <div className={ui.container}>
      <header className={styles.pageHead}><h1>{t("checkout.title")}</h1></header>
      <form className={styles.checkout} onSubmit={(e) => void submit(e)}>
        <div className={styles.checkoutMain}>
          <fieldset className={styles.fs}>
            <legend>{t("checkout.contact")}</legend>
            <div className={styles.grid2}>
              {field("email", t("checkout.email"), "email", "email")}
              {field("phone", t("checkout.phone"), "tel", "tel")}
              {field("firstName", t("checkout.firstName"), "text", "given-name")}
              {field("lastName", t("checkout.lastName"), "text", "family-name")}
            </div>
          </fieldset>
          <fieldset className={styles.fs}>
            <legend>{t("checkout.address")}</legend>
            <div className={styles.grid2}>
              {field("street", t("checkout.street"), "text", "street-address")}
              {field("postcode", t("checkout.postcode"), "text", "postal-code")}
              {field("city", t("checkout.city"), "text", "address-level2")}
            </div>
            <label className={styles.checkbox}>
              <input type="checkbox" checked={invoice} onChange={(e) => setInvoice(e.target.checked)} /> {t("checkout.invoice")}
            </label>
            {invoice ? <div className={styles.grid2}>{field("nip", t("checkout.nip"))}{field("company", t("checkout.company"), "text", "organization")}</div> : null}
          </fieldset>
          <fieldset className={styles.fs}>
            <legend>{t("checkout.shipping")}</legend>
            {shippingMethods.map((m) => (
              <label key={m.id} className={`${styles.radioCard} ${shippingId === m.id ? styles.radioActive : ""}`}>
                <input type="radio" name="shipping" value={m.id} required checked={shippingId === m.id} onChange={() => { setShippingId(m.id); setPickupPoint(null); setLocalError(null); void onSelectShipping(m.id); }} />
                <span className={styles.radioLabel}>
                  {m.label}
                  {m.etaDays ? <small>{t("checkout.etaDays", { min: m.etaDays[0], max: m.etaDays[1] })}</small> : null}
                  {m.requiresPickupPoint && shippingId === m.id ? <small>{t("checkout.pickupPoint")}</small> : null}
                </span>
                <strong>{formatMoney(m.price, locale)}</strong>
              </label>
            ))}
            {(() => {
              const m = shippingMethods.find((x) => x.id === shippingId);
              return m?.requiresPickupPoint && onSearchPickupPoints ? (
                <PickupPointPicker methodId={m.id} search={onSearchPickupPoints} value={pickupPoint} onChange={(p) => { setPickupPoint(p); setLocalError(null); }} />
              ) : null;
            })()}
          </fieldset>
          <fieldset className={styles.fs}>
            <legend>{t("checkout.payment")}</legend>
            {paymentMethods.map((m, i) => (
              <label key={m.id} className={styles.radioCard}>
                <input type="radio" name="payment" value={m.id} required defaultChecked={i === 0} />
                <span className={styles.radioLabel}>{m.label}</span>
              </label>
            ))}
          </fieldset>
          <label className={styles.checkbox}><input type="checkbox" name="terms" required /> {t("checkout.terms")}</label>
          <label className={styles.checkbox}><input type="checkbox" name="marketing" /> {t("checkout.marketing")}</label>
          {localError ?? error ? <p role="alert" className={styles.error}>{localError ?? error}</p> : null}
        </div>
        <aside className={styles.summary}>
          <CartLines cart={cart} />
          <Totals cart={cart} />
          <button type="submit" className={`${ui.button} ${ui.buttonBlock}`} disabled={busy}>{t("checkout.submit")}</button>
        </aside>
      </form>
    </div>
  );
}

/** ISO country of the shop's locale region ("en-US" -> "US"); "PL" when the locale has no region. */
function countryOf(locale: string): string {
  return locale.split("-")[1]?.toUpperCase() ?? "PL";
}

export function ThankYouPage({ orderId }: { orderId: string }) {
  const { t, Link, urls, capabilities } = useStorefront();
  return (
    <div className={`${ui.container} ${styles.empty}`}>
      <h1>{t("checkout.thanks")}</h1>
      {/* Hosted checkout (Shopify) shows its own order status page; this page is only reached via a custom redirect. */}
      <p>{capabilities.checkout === "hosted" ? t("checkout.thanksHosted") : t("checkout.thanksBody", { id: orderId })}</p>
      <Link to={urls.home} className={ui.button}>{t("cart.continue")}</Link>
    </div>
  );
}

export function ContentPage({ page }: { page: ContentPageData }) {
  const { t, urls } = useStorefront();
  return (
    <div className={ui.container}>
      <Breadcrumbs items={[{ label: t("nav.home"), href: urls.home }, { label: page.title }]} />
      <article className={styles.prose}>
        <h1>{page.title}</h1>
        {page.body.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
      </article>
    </div>
  );
}

export function NotFoundPage() {
  const { t, Link, urls } = useStorefront();
  return (
    <div className={`${ui.container} ${styles.empty}`}>
      <h1>404</h1>
      <p>{t("common.notFound")}</p>
      <Link to={urls.home} className={ui.button}>{t("common.backHome")}</Link>
    </div>
  );
}
