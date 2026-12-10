import { overridable, useStorefront } from "../context/StorefrontContext.js";
import ui from "./ui.module.css";
import styles from "./Footer.module.css";

function FooterImpl() {
  const { shop, categories, Link, urls, t } = useStorefront();
  return (
    <footer className={styles.footer}>
      <div className={`${ui.container} ${styles.cols}`}>
        <div className={styles.brand}>
          <strong className={styles.logo}>{shop.name}</strong>
          {shop.tagline ? <p className={ui.muted}>{shop.tagline}</p> : null}
          {shop.contactEmail ? <p><a href={`mailto:${shop.contactEmail}`}>{shop.contactEmail}</a></p> : null}
          {shop.contactPhone ? <p><a href={`tel:${shop.contactPhone.replace(/\s/g, "")}`}>{shop.contactPhone}</a></p> : null}
        </div>
        <nav aria-label={t("footer.shop")}>
          <h2 className={styles.colTitle}>{t("footer.shop")}</h2>
          <ul>{categories.filter((c) => !c.parentId).map((c) => <li key={c.id}><Link to={urls.category(c.slug)}>{c.name}</Link></li>)}</ul>
        </nav>
        <nav aria-label={t("footer.help")}>
          <h2 className={styles.colTitle}>{t("footer.help")}</h2>
          <ul>
            <li><Link to={urls.page(urls.pages.shippingReturns)}>{t("footer.shippingReturns")}</Link></li>
            <li><Link to={urls.page(urls.pages.contact)}>{t("footer.contact")}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t("footer.company")}>
          <h2 className={styles.colTitle}>{t("footer.company")}</h2>
          <ul>
            <li><Link to={urls.page(urls.pages.about)}>{t("footer.about")}</Link></li>
            <li><Link to={urls.page(urls.pages.terms)}>{t("footer.legal")}</Link></li>
            <li><Link to={urls.page(urls.pages.privacy)}>{t("footer.privacy")}</Link></li>
          </ul>
        </nav>
      </div>
      <div className={`${ui.container} ${styles.bottom}`}>
        <span>© {shop.name}</span>
      </div>
    </footer>
  );
}

export const Footer = overridable("Footer", FooterImpl);
