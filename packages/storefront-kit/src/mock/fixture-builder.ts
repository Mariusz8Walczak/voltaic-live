import type { FoodInfo, Product, ProductBadge, ProductOption, Variant } from "../types.js";
import { placeholderImage, type PlaceholderShape } from "./placeholder.js";

/** Compact, deterministic product spec for mock catalogues. Prices in whole PLN (or other major unit). */
export interface FixtureSpec {
  id: string;
  name: string;
  category: string;
  price: number;
  /** Price for a given option combination (index = position in the cartesian product). */
  priceFor?: (opts: Record<string, string>, index: number) => number;
  compareAt?: number;
  lowest30d?: number;
  options?: ProductOption[];
  shape: PlaceholderShape;
  hue: number;
  vivid?: boolean;
  /** Image shapes for gallery positions 2..n (defaults to "scene"). */
  extraShapes?: PlaceholderShape[];
  badges?: ProductBadge[];
  /** Variant keys (option values joined by "|") that are out of stock. */
  outOfStock?: string[];
  rating?: [number, number];
  summary: string;
  description?: string;
  specs?: [string, string][];
  related?: string[];
  attributes?: [code: string, label: string, value: string, valueLabel: string][];
  /** Sold by measure: unit price = price / size (e.g. 0.5 kg pack -> price per 1 kg). */
  measure?: { size: number; unit: string };
  leadTimeDays?: number;
  foodInfo?: FoodInfo;
  /** Returnable container deposit in major units, per variant (function) or flat. */
  deposit?: number | ((opts: Record<string, string>) => number);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function cartesian(options: ProductOption[]): Record<string, string>[] {
  return options.reduce<Record<string, string>[]>(
    (acc, opt) => acc.flatMap((combo) => opt.values.map((v) => ({ ...combo, [opt.code]: v.value }))),
    [{}],
  );
}

/** Alt text of gallery image n (0-based, n >= 1). Default Polish ("— ujęcie 2"). */
export type ViewLabel = (name: string, n: number) => string;
const PL_VIEW: ViewLabel = (name, n) => `${name} — ujęcie ${n + 1}`;
export const EN_VIEW_LABEL: ViewLabel = (name, n) => `${name} — view ${n + 1}`;

export function buildFixtureProduct(s: FixtureSpec, currency: string, viewLabel: ViewLabel = PL_VIEW): Product {
  const options = s.options ?? [];
  const combos = cartesian(options);
  const variants: Variant[] = combos.map((opts, i) => {
    const major = s.priceFor ? s.priceFor(opts, i) : s.price;
    const key = options.map((o) => opts[o.code]).join("|");
    const v: Variant = {
      id: `${s.id}-v${i + 1}`,
      sku: `${s.id.toUpperCase()}-${i + 1}`,
      options: opts,
      price: { amount: Math.round(major * 100), currency },
      inStock: !(s.outOfStock ?? []).includes(key),
    };
    if (s.compareAt) v.compareAtPrice = { amount: Math.round((s.compareAt + (major - s.price)) * 100), currency };
    if (s.lowest30d) v.lowestPrice30d = { amount: Math.round((s.lowest30d + (major - s.price)) * 100), currency };
    if (s.leadTimeDays) v.leadTimeDays = s.leadTimeDays;
    const dep = typeof s.deposit === "function" ? s.deposit(opts) : s.deposit;
    if (dep) v.deposit = { amount: Math.round(dep * 100), currency };
    if (s.measure) v.unitPrice = { price: { amount: Math.round((major / s.measure.size) * 100), currency }, unit: s.measure.unit };
    return v;
  });
  const shapes = [s.shape, ...(s.extraShapes ?? ["scene", s.shape])];
  const images = shapes.map((shape, n) =>
    placeholderImage(n === 0 ? s.name : viewLabel(s.name, n), (s.hue + n * 12) % 360, shape, 800, 1000, s.vivid ?? false),
  );
  const p: Product = {
    id: s.id,
    slug: slugify(s.name),
    name: s.name,
    summary: s.summary,
    description: s.description ?? s.summary,
    categoryIds: [s.category],
    images,
    options,
    variants,
    badges: s.badges ?? [],
    specs: (s.specs ?? []).map(([label, value]) => ({ label, value })),
    relatedIds: s.related ?? [],
  };
  if (s.rating) p.rating = { average: s.rating[0], count: s.rating[1] };
  if (s.attributes) p.attributes = s.attributes.map(([code, label, value, valueLabel]) => ({ code, label, value, valueLabel }));
  if (s.foodInfo) p.foodInfo = s.foodInfo;
  return p;
}

export function countProducts<C extends { id: string; productCount: number }>(categories: C[], products: Product[]): C[] {
  for (const c of categories) c.productCount = products.filter((p) => p.categoryIds.includes(c.id)).length;
  return categories;
}
