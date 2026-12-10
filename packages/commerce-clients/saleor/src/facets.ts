/**
 * Faceted navigation on Saleor.
 *
 * Saleor filters products (`products(where: { attributes })`) but has no facet-count API. We compute disjunctive facet
 * counts ourselves: a value's count = products matching every *other* active filter plus this value (the usual
 * "OR within a facet, AND across facets" model).
 *  - Base set <= 100 products (one category or search result): one query fetches the base set with its attributes and
 *    counts are computed in memory (exact, one round-trip).
 *  - Larger base sets: one GraphQL request with an aliased `products(first: 1, where: ...) { totalCount }` per facet value.
 *
 * URL value codes: choice attributes use Saleor value slugs, booleans "yes"/"no", numeric attributes bucket codes
 * (see NumericBucket), availability "in-stock".
 */
import type { Facet, FacetValue } from "@ecomm/storefront-kit";
import { attributeFacetValues, cleanLabel, type RawAssignedAttribute } from "./mapping.js";

export interface NumericBucket {
  value: string;
  label: string;
  min?: number;
  max?: number;
}

export type FacetDef =
  | { code: string; kind: "choice"; label?: string }
  | { code: string; kind: "boolean"; label?: string; yes?: string; no?: string }
  | { code: string; kind: "numeric"; label?: string; buckets: NumericBucket[] }
  | { code: "availability"; kind: "availability"; label?: string };

export interface AttributeMeta {
  slug: string;
  name: string;
  inputType: string;
  choices: { slug: string; name: string; value: string | null }[];
}

/** Product as needed for in-memory facet matching. */
export interface FacetProduct {
  id: string;
  attributes: RawAssignedAttribute[];
  variants: { quantityAvailable: number | null; attributes: RawAssignedAttribute[] }[];
}

export type Filters = Record<string, string[]>;

export type WhereInput = Record<string, unknown>;

function inBucket(n: number, b: NumericBucket): boolean {
  return (b.min === undefined || n >= b.min) && (b.max === undefined || n <= b.max);
}

/** Saleor `where.attributes` entry for one facet selection, or null when the selection does not constrain. */
export function attributeWhere(def: FacetDef, selected: string[], knownNumbers: number[] = []): Record<string, unknown> | null {
  if (!selected.length || def.kind === "availability") return null;
  switch (def.kind) {
    case "choice":
      return { slug: def.code, value: { slug: { oneOf: [...selected].sort() } } };
    case "boolean": {
      const yes = selected.includes("yes");
      const no = selected.includes("no");
      if (yes === no) return null; // both (or neither known value) = no constraint
      return { slug: def.code, value: { boolean: yes } };
    }
    case "numeric": {
      const buckets = def.buckets.filter((b) => selected.includes(b.value));
      if (!buckets.length) return null;
      if (buckets.length === 1) {
        const b = buckets[0]!;
        const range: Record<string, number> = {};
        if (b.min !== undefined) range.gte = b.min;
        if (b.max !== undefined) range.lte = b.max;
        return { slug: def.code, value: { numeric: { range } } };
      }
      // Several buckets = OR: Saleor ANDs attribute entries, so list the known values inside the selected buckets.
      const values = [...new Set(knownNumbers.filter((n) => buckets.some((b) => inBucket(n, b))))].sort((a, b) => a - b);
      return { slug: def.code, value: { numeric: { oneOf: values.length ? values : [-1] } } };
    }
  }
}

/** Full `ProductWhereInput` for a listing: base (category) + every active filter except `exclude`. */
export function buildWhere(base: WhereInput, defs: FacetDef[], filters: Filters, exclude?: string, knownNumbers: Record<string, number[]> = {}): WhereInput {
  const attributes: Record<string, unknown>[] = [];
  const where: WhereInput = { ...base };
  for (const def of defs) {
    if (def.code === exclude) continue;
    const sel = filters[def.code] ?? [];
    if (def.kind === "availability") {
      if (sel.includes("in-stock")) where.stockAvailability = "IN_STOCK";
      continue;
    }
    const a = attributeWhere(def, sel, knownNumbers[def.code]);
    if (a) attributes.push(a);
  }
  if (attributes.length) where.attributes = attributes;
  return where;
}

function allAttributes(p: FacetProduct): RawAssignedAttribute[] {
  return [...p.attributes, ...p.variants.flatMap((v) => v.attributes)];
}

/** Facet value codes a product has for a facet (product + variant attributes). */
export function productValues(p: FacetProduct, def: FacetDef): Set<string> {
  if (def.kind === "availability") return new Set(p.variants.some((v) => (v.quantityAvailable ?? 0) > 0) ? ["in-stock"] : []);
  const attrs = allAttributes(p).filter((a) => a.attribute.slug === def.code);
  if (def.kind === "numeric") {
    const nums = attrs.map((a) => a.numeric).filter((n): n is number => typeof n === "number");
    return new Set(def.buckets.filter((b) => nums.some((n) => inBucket(n, b))).map((b) => b.value));
  }
  return new Set(attrs.flatMap(attributeFacetValues));
}

function matches(p: FacetProduct, def: FacetDef, selected: string[]): boolean {
  if (!selected.length) return true;
  if (def.kind === "boolean" && selected.includes("yes") && selected.includes("no")) return true;
  const have = productValues(p, def);
  return selected.some((v) => have.has(v));
}

export function numbersByAttribute(products: FacetProduct[], defs: FacetDef[]): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const def of defs) {
    if (def.kind !== "numeric") continue;
    const nums = new Set<number>();
    for (const p of products) for (const a of allAttributes(p)) if (a.attribute.slug === def.code && typeof a.numeric === "number") nums.add(a.numeric);
    out[def.code] = [...nums];
  }
  return out;
}

/** Candidate values per facet (label, swatch), in display order. */
export function candidateValues(def: FacetDef, meta: AttributeMeta | undefined): Omit<FacetValue, "count">[] {
  switch (def.kind) {
    case "availability":
      return [{ value: "in-stock", label: "In stock" }];
    case "boolean":
      return [
        { value: "yes", label: def.yes ?? "Yes" },
        { value: "no", label: def.no ?? "No" },
      ];
    case "numeric":
      return def.buckets.map((b) => ({ value: b.value, label: b.label }));
    case "choice":
      return (meta?.choices ?? []).map((c) => ({
        value: c.slug,
        label: c.name,
        ...(meta?.inputType === "SWATCH" && c.value ? { swatch: c.value } : {}),
      }));
  }
}

export function facetLabel(def: FacetDef, meta: AttributeMeta | undefined): string {
  if (def.label) return def.label;
  if (def.kind === "availability") return "Availability";
  return meta ? cleanLabel(meta.name) : def.code;
}

export function facetType(def: FacetDef, meta: AttributeMeta | undefined): Facet["type"] {
  return def.kind === "choice" && meta?.inputType === "SWATCH" ? "swatch" : "list";
}

/**
 * Disjunctive counts in memory. Values with zero matches are dropped unless selected (so a shopper can always
 * unselect); facets left with no values are dropped.
 */
export function countFacets(products: FacetProduct[], defs: FacetDef[], meta: Map<string, AttributeMeta>, filters: Filters): Facet[] {
  const facets: Facet[] = [];
  for (const def of defs) {
    const others = products.filter((p) => defs.every((d) => d.code === def.code || matches(p, d, filters[d.code] ?? [])));
    const m = meta.get(def.code);
    const selected = filters[def.code] ?? [];
    const values: FacetValue[] = candidateValues(def, m)
      .map((v) => ({ ...v, count: others.filter((p) => productValues(p, def).has(v.value)).length }))
      .filter((v) => v.count > 0 || selected.includes(v.value));
    if (values.length) facets.push({ code: def.code, label: facetLabel(def, m), type: facetType(def, m), values });
  }
  return facets;
}

/** Aliased count query for base sets too large to count in memory. Returns the document and its variables. */
export function aliasedCountQuery(
  defs: FacetDef[],
  meta: Map<string, AttributeMeta>,
  base: WhereInput,
  filters: Filters,
  knownNumbers: Record<string, number[]>,
): { query: string; variables: Record<string, unknown>; keys: { alias: string; code: string; value: string }[] } {
  const keys: { alias: string; code: string; value: string }[] = [];
  const variables: Record<string, unknown> = {};
  const fields: string[] = [];
  const varDefs: string[] = [];
  defs.forEach((def, i) => {
    candidateValues(def, meta.get(def.code)).forEach((v, j) => {
      const alias = `f${i}_${j}`;
      const where = buildWhere(base, defs, { ...filters, [def.code]: [v.value] }, undefined, knownNumbers);
      variables[alias] = where;
      varDefs.push(`$${alias}: ProductWhereInput`);
      fields.push(`${alias}: products(first: 1, channel: $channel, search: $search, where: $${alias}) { totalCount }`);
      keys.push({ alias, code: def.code, value: v.value });
    });
  });
  const query = `query FacetCounts($channel: String!, $search: String, ${varDefs.join(", ")}) { ${fields.join("\n")} }`;
  return { query, variables, keys };
}
