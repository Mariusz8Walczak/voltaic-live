import { useState } from "react";
import { formatMoney } from "@ecomm/storefront-kit";
import { overridable, useStorefront } from "../context/StorefrontContext.js";
import { Icon } from "../components/Icon.js";
import { ProductCard } from "../components/ProductCard.js";
import ui from "../components/ui.module.css";
import styles from "./Sections.module.css";
import type { ResolvedSection } from "./types.js";

type S<K extends ResolvedSection["type"]> = Extract<ResolvedSection, { type: K }>;

function Hero({ s, first }: { s: S<"hero">; first: boolean }) {
  const { Link } = useStorefront();
  return (
    <section className={`${styles.hero} ${styles[`hero-${s.layout ?? "split"}`]}`}>
      <div className={styles.heroMedia}>
        <img src={s.image.src} alt={s.image.alt} width={s.image.width} height={s.image.height} fetchPriority={first ? "high" : undefined} loading={first ? "eager" : "lazy"} />
      </div>
      <div className={styles.heroText}>
        {s.eyebrow ? <p className={ui.eyebrow}>{s.eyebrow}</p> : null}
        {first ? <h1 className={styles.heroTitle}>{s.title}</h1> : <h2 className={styles.heroTitle}>{s.title}</h2>}
        {s.text ? <p className={styles.heroLead}>{s.text}</p> : null}
        <div className={styles.ctaRow}>
          {s.cta ? <Link to={s.cta.href} className={ui.button}>{s.cta.label}</Link> : null}
          {s.secondaryCta ? <Link to={s.secondaryCta.href} className={ui.buttonGhost}>{s.secondaryCta.label}</Link> : null}
        </div>
      </div>
    </section>
  );
}

function Usp({ s }: { s: S<"usp"> }) {
  return (
    <section className={`${ui.container} ${styles.usp}`} aria-label="USP">
      <ul>
        {s.items.map((i) => (
          <li key={i.title}>
            <Icon name={i.icon} size={28} />
            <div><strong>{i.title}</strong><p>{i.text}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SectionHead({ title, eyebrow, viewAll }: { title: string; eyebrow?: string | undefined; viewAll?: { label: string; href: string } | undefined }) {
  const { Link } = useStorefront();
  return (
    <div className={ui.sectionHead}>
      <div>
        {eyebrow ? <p className={ui.eyebrow}>{eyebrow}</p> : null}
        <h2>{title}</h2>
      </div>
      {viewAll ? <Link to={viewAll.href} className={ui.linkMore}>{viewAll.label} →</Link> : null}
    </div>
  );
}

function CategoryTiles({ s }: { s: S<"category-tiles"> }) {
  const { Link, urls, t } = useStorefront();
  return (
    <section className={`${ui.container} ${ui.section}`}>
      <SectionHead title={s.title} eyebrow={s.eyebrow} />
      <ul className={`${styles.tiles} ${s.layout === "mosaic" ? styles.mosaic : ""}`}>
        {s.resolved.map((c) => (
          <li key={c.id}>
            <Link to={urls.category(c.slug)} className={styles.tile}>
              {c.image ? <img src={c.image.src} alt="" width={c.image.width} height={c.image.height} loading="lazy" /> : null}
              <span className={styles.tileLabel}>
                <strong>{c.name}</strong>
                <span>{t("common.productsCount", { count: c.productCount })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductCarousel({ s }: { s: S<"product-carousel"> }) {
  return (
    <section className={`${ui.container} ${ui.section}`}>
      <SectionHead title={s.title} eyebrow={s.eyebrow} viewAll={s.viewAll} />
      <ul className={styles.carousel}>
        {s.products.map((p) => (
          <li key={p.id}><ProductCard product={p} variant={s.cardVariant ?? "classic"} /></li>
        ))}
      </ul>
    </section>
  );
}

function Story({ s }: { s: S<"story"> }) {
  const { Link } = useStorefront();
  return (
    <section className={`${ui.container} ${ui.section} ${styles.story} ${s.reverse ? styles.reverse : ""}`}>
      <img src={s.image.src} alt={s.image.alt} width={s.image.width} height={s.image.height} loading="lazy" className={styles.storyImg} />
      <div className={styles.storyText}>
        {s.eyebrow ? <p className={ui.eyebrow}>{s.eyebrow}</p> : null}
        <h2>{s.title}</h2>
        <p>{s.text}</p>
        {s.cta ? <Link to={s.cta.href} className={ui.buttonGhost}>{s.cta.label}</Link> : null}
      </div>
    </section>
  );
}

function Lookbook({ s }: { s: S<"lookbook"> }) {
  const { Link, urls, locale } = useStorefront();
  const [active, setActive] = useState<number | null>(null);
  return (
    <section className={`${ui.container} ${ui.section}`}>
      <SectionHead title={s.title} />
      <div className={styles.lookbook}>
        <img src={s.image.src} alt={s.image.alt} width={s.image.width} height={s.image.height} loading="lazy" />
        {s.hotspots.map((h, i) => {
          const p = s.products.find((x) => x.id === h.productId);
          if (!p) return null;
          return (
            <div key={h.productId} className={styles.hotspot} style={{ left: `${h.x}%`, top: `${h.y}%` }}>
              <button type="button" aria-expanded={active === i} aria-label={p.name} onClick={() => setActive(active === i ? null : i)} />
              {active === i ? (
                <Link to={urls.product(p.slug)} className={styles.hotspotCard}>
                  <strong>{p.name}</strong>
                  <span>{formatMoney(p.price, locale)}</span>
                </Link>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PromoBanner({ s }: { s: S<"promo-banner"> }) {
  const { Link } = useStorefront();
  return (
    <section className={`${ui.container} ${ui.section}`}>
      <div className={`${styles.promo} ${styles[`promo-${s.tone ?? "accent"}`]}`}>
        <div>
          <h2>{s.title}</h2>
          {s.text ? <p>{s.text}</p> : null}
        </div>
        {s.cta ? <Link to={s.cta.href} className={ui.button}>{s.cta.label}</Link> : null}
      </div>
    </section>
  );
}

function Testimonials({ s }: { s: S<"testimonials"> }) {
  return (
    <section className={`${ui.container} ${ui.section}`}>
      <SectionHead title={s.title} />
      <ul className={styles.quotes}>
        {s.items.map((q) => (
          <li key={q.author}>
            <blockquote>
              <p>„{q.quote}”</p>
              <footer>— {q.author}{q.place ? `, ${q.place}` : ""}</footer>
            </blockquote>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BlogPosts({ s }: { s: S<"blog-posts"> }) {
  const { Link, urls, t, locale } = useStorefront();
  return (
    <section className={`${ui.container} ${ui.section}`}>
      <SectionHead title={s.title} />
      <ul className={styles.posts}>
        {s.posts.map((p) => (
          <li key={p.slug}>
            <article>
              {p.image ? <img src={p.image.src} alt="" width={p.image.width} height={p.image.height} loading="lazy" /> : null}
              <time dateTime={p.publishedAt}>{new Date(`${p.publishedAt}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time>
              <h3><Link to={urls.post(p.slug)}>{p.title}</Link></h3>
              <p>{p.excerpt}</p>
              <span className={ui.linkMore}>{t("blog.readMore")} →</span>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Newsletter() {
  const { t } = useStorefront();
  const [done, setDone] = useState(false);
  return (
    <section className={`${ui.container} ${ui.section}`}>
      <div className={styles.newsletter}>
        <h2>{t("newsletter.title")}</h2>
        <p>{t("newsletter.body")}</p>
        {done ? (
          <p role="status">✓</p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); setDone(true); }} className={styles.newsletterForm}>
            <label htmlFor="newsletter-email" className="visually-hidden">{t("newsletter.placeholder")}</label>
            <input id="newsletter-email" type="email" required placeholder={t("newsletter.placeholder")} className={ui.input} autoComplete="email" />
            <button type="submit" className={ui.button}>{t("newsletter.submit")}</button>
          </form>
        )}
      </div>
    </section>
  );
}

function HomeSectionsImpl({ sections }: { sections: ResolvedSection[] }) {
  return (
    <>
      {sections.map((s, i) => {
        const key = `${s.type}-${i}`;
        switch (s.type) {
          case "hero": return <Hero key={key} s={s} first={i === 0} />;
          case "usp": return <Usp key={key} s={s} />;
          case "category-tiles": return <CategoryTiles key={key} s={s} />;
          case "product-carousel": return <ProductCarousel key={key} s={s} />;
          case "story": return <Story key={key} s={s} />;
          case "lookbook": return <Lookbook key={key} s={s} />;
          case "promo-banner": return <PromoBanner key={key} s={s} />;
          case "testimonials": return <Testimonials key={key} s={s} />;
          case "blog-posts": return <BlogPosts key={key} s={s} />;
          case "newsletter": return <Newsletter key={key} />;
          default: return null;
        }
      })}
    </>
  );
}

export const HomeSections = overridable("HomeSections", HomeSectionsImpl);
