import { useState } from "react";
import type { Facet, ProductPage, SortKey } from "@ecomm/storefront-kit";
import { useStorefront } from "../context/StorefrontContext.js";
import { Icon } from "./Icon.js";
import ui from "./ui.module.css";
import styles from "./Listing.module.css";

export type Filters = Record<string, string[]>;

export interface ListingState {
  filters: Filters;
  sort: SortKey;
  page: number;
}

/** Shell supplies how a listing state maps to a URL (query string), so filtering is plain navigation (SSR, no reload with the router). */
export type HrefFor = (next: Partial<ListingState>) => string;

export function toggleFilter(filters: Filters, code: string, value: string): Filters {
  const current = filters[code] ?? [];
  const nextValues = current.includes(value) ? current.filter((v) => v !== value) : [...current, value].sort();
  const next: Filters = { ...filters, [code]: nextValues };
  if (nextValues.length === 0) delete next[code];
  return next;
}

function FacetList({ facets, state, hrefFor }: { facets: Facet[]; state: ListingState; hrefFor: HrefFor }) {
  const { Link } = useStorefront();
  return (
    <>
      {facets.map((f) => (
        <fieldset key={f.code} className={styles.facet}>
          <legend>{f.label}</legend>
          <ul className={f.type === "swatch" ? styles.swatchList : styles.valueList}>
            {f.values.map((v) => {
              const active = (state.filters[f.code] ?? []).includes(v.value);
              return (
                <li key={v.value}>
                  <Link
                    to={hrefFor({ filters: toggleFilter(state.filters, f.code, v.value), page: 1 })}
                    className={`${styles.facetValue} ${active ? styles.active : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className={styles.check} aria-hidden="true" style={v.swatch ? { background: v.swatch } : undefined} />
                    <span>{v.label}</span>
                    <span className={styles.count}>({v.count})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </fieldset>
      ))}
    </>
  );
}

const SORTS: SortKey[] = ["featured", "price-asc", "price-desc", "newest", "name"];

export function ListingToolbar({ facets, state, hrefFor, total }: { facets: Facet[]; state: ListingState; hrefFor: HrefFor; total: number }) {
  const { t, Link } = useStorefront();
  const [open, setOpen] = useState(false);
  const activeCount = Object.values(state.filters).reduce((n, v) => n + v.length, 0);
  return (
    <div className={styles.toolbar}>
      <button type="button" className={`${ui.buttonGhost} ${styles.filterButton}`} onClick={() => setOpen(true)}>
        <Icon name="filter" size={18} /> {t("listing.filters")} {activeCount ? `(${activeCount})` : ""}
      </button>
      <p className={styles.results} aria-live="polite">{t("listing.results", { count: total })}</p>
      <details className={styles.sort}>
        <summary>{t("listing.sort")}: {t(`listing.sort.${state.sort}`)}</summary>
        <ul>
          {SORTS.map((s) => (
            <li key={s}>
              <Link to={hrefFor({ sort: s, page: 1 })} aria-current={s === state.sort ? "page" : undefined}>{t(`listing.sort.${s}`)}</Link>
            </li>
          ))}
        </ul>
      </details>
      {open ? (
        <div className={styles.drawerRoot}>
          <div className={styles.overlay} onClick={() => setOpen(false)} />
          <div className={styles.drawer} role="dialog" aria-modal="true" aria-label={t("listing.filters")}>
            <div className={styles.drawerHead}>
              <h2>{t("listing.filters")}</h2>
              <button type="button" className={ui.iconButton} onClick={() => setOpen(false)} aria-label={t("header.close")}><Icon name="close" /></button>
            </div>
            <FacetList facets={facets} state={state} hrefFor={hrefFor} />
            <button type="button" className={`${ui.button} ${ui.buttonBlock}`} onClick={() => setOpen(false)}>
              {t("listing.showResults")} ({total})
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function FacetSidebar({ facets, state, hrefFor }: { facets: Facet[]; state: ListingState; hrefFor: HrefFor }) {
  const { t, Link } = useStorefront();
  const hasActive = Object.keys(state.filters).length > 0;
  return (
    <aside className={styles.sidebar} aria-label={t("listing.filters")}>
      <FacetList facets={facets} state={state} hrefFor={hrefFor} />
      {hasActive ? <Link to={hrefFor({ filters: {}, page: 1 })} className={ui.linkMore}>{t("listing.clearFilters")}</Link> : null}
    </aside>
  );
}

export function Pagination({ page, hrefFor }: { page: ProductPage; hrefFor: HrefFor }) {
  const { t, Link } = useStorefront();
  if (page.pageCount <= 1) return null;
  return (
    <nav className={styles.pagination} aria-label={t("listing.page", { page: page.page, count: page.pageCount })}>
      {page.page > 1 ? <Link to={hrefFor({ page: page.page - 1 })} className={ui.buttonGhost}>{t("listing.prev")}</Link> : <span />}
      <span>{t("listing.page", { page: page.page, count: page.pageCount })}</span>
      {page.page < page.pageCount ? <Link to={hrefFor({ page: page.page + 1 })} className={ui.buttonGhost}>{t("listing.next")}</Link> : <span />}
    </nav>
  );
}
