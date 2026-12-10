import { useEffect, useState } from "react";
import { useStorefront } from "../context/StorefrontContext.js";
import ui from "./ui.module.css";
import styles from "./ConsentBanner.module.css";

const KEY = "consent.v1";

export type ConsentState = { analytics: boolean; marketing: boolean };

/**
 * Minimal consent banner (Consent Mode v2 signals are emitted by the shell via onChange).
 * Rendered only after hydration, so SSR output is stable and has no CLS.
 */
export function ConsentBanner({ onChange }: { onChange?: (s: ConsentState) => void }) {
  const { t, Link, urls } = useStorefront();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(window.localStorage.getItem(KEY) === null);
  }, []);
  if (!visible) return null;
  const decide = (s: ConsentState) => {
    window.localStorage.setItem(KEY, JSON.stringify(s));
    onChange?.(s);
    setVisible(false);
  };
  return (
    <section className={styles.banner} aria-label={t("consent.title")}>
      <div>
        <h2 className={styles.title}>{t("consent.title")}</h2>
        <p className={styles.body}>
          {t("consent.body")} <Link to={urls.page(urls.pages.privacy)}>{t("footer.privacy")}</Link>
        </p>
      </div>
      <div className={styles.actions}>
        <button type="button" className={ui.buttonGhost} onClick={() => decide({ analytics: false, marketing: false })}>{t("consent.reject")}</button>
        <button type="button" className={ui.button} onClick={() => decide({ analytics: true, marketing: true })}>{t("consent.accept")}</button>
      </div>
    </section>
  );
}
