import type { SortKey } from "@ecomm/storefront-kit";
import type { HrefFor, ListingState } from "@ecomm/template-atelier";

const SORTS: SortKey[] = ["featured", "price-asc", "price-desc", "newest", "name"];
const RESERVED = new Set(["sort", "page", "q"]);

/** URL <-> listing state. Filters as ?drewno=dab,orzech - stable, shareable, SSR-friendly. */
export function parseListing(url: URL): ListingState & { q: string } {
  const filters: Record<string, string[]> = {};
  for (const [k, v] of url.searchParams) {
    if (RESERVED.has(k) || !v) continue;
    filters[k] = v.split(",").filter(Boolean).sort();
  }
  const sortParam = url.searchParams.get("sort") as SortKey | null;
  const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  return {
    filters,
    sort: sortParam && SORTS.includes(sortParam) ? sortParam : "featured",
    page: Number.isFinite(page) && page > 0 ? page : 1,
    q: url.searchParams.get("q") ?? "",
  };
}

export function makeHrefFor(pathname: string, state: ListingState & { q: string }): HrefFor {
  return (next) => {
    const s = { ...state, ...next };
    const params = new URLSearchParams();
    if (s.q) params.set("q", s.q);
    for (const k of Object.keys(s.filters).sort()) {
      const vals = s.filters[k];
      if (vals && vals.length) params.set(k, vals.join(","));
    }
    if (s.sort !== "featured") params.set("sort", s.sort);
    if (s.page > 1) params.set("page", String(s.page));
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
}
