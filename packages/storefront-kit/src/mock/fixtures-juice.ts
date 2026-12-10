import type { Category, ContentPage, FoodInfo, Post, Product, ProductBadge, ProductOption, Variant } from "../types.js";
import { placeholderImage, type PlaceholderShape } from "./placeholder.js";

/**
 * Synthetic cold-pressed juice catalogue (family `press`). Fictional producer, fictional products.
 * Nutrition values are illustrative placeholders, not real lab data. Deterministic.
 */

const CUR = "PLN";

const SIZES: ProductOption = {
  code: "pojemnosc",
  label: "Pojemność",
  display: "button",
  values: [
    { value: "250ml", label: "250 ml" },
    { value: "750ml", label: "750 ml" },
    { value: "3l", label: "3 l (karton z kranikiem)" },
  ],
};

const FREQUENCY: ProductOption = {
  code: "czestotliwosc",
  label: "Dostawa",
  display: "button",
  values: [
    { value: "co-tydzien", label: "co tydzień" },
    { value: "co-2-tygodnie", label: "co 2 tygodnie" },
  ],
};

export const categories: Category[] = [
  { id: "j-jednoowocowe", slug: "soki-jednoowocowe", name: "Soki jednoowocowe", description: "Jeden owoc, jedna odmiana, zero dodatków.", productCount: 0, image: placeholderImage("Soki jednoowocowe", 8, "bottle", 800, 800, true) },
  { id: "j-mieszanki", slug: "mieszanki", name: "Mieszanki", description: "Owoce i warzywa tłoczone razem, w sezonowych proporcjach.", productCount: 0, image: placeholderImage("Mieszanki", 95, "bottles", 800, 800, true) },
  { id: "j-shoty", slug: "shoty", name: "Shoty", description: "Małe butelki z imbirem, cytryną i kurkumą.", productCount: 0, image: placeholderImage("Shoty", 45, "bottles", 800, 800, true) },
  { id: "j-zestawy", slug: "zestawy", name: "Zestawy i skrzynki", description: "Zestawy degustacyjne i skrzynki do składania samodzielnie.", productCount: 0, image: placeholderImage("Zestawy", 28, "box", 800, 800, true) },
  { id: "j-abonament", slug: "abonament", name: "Abonament", description: "Świeże soki pod drzwi co tydzień lub co dwa tygodnie.", productCount: 0, image: placeholderImage("Abonament", 140, "box", 800, 800, true) },
];

interface Spec {
  id: string;
  name: string;
  category: string;
  price: number; // PLN for the first option value
  priceSteps?: number[]; // PLN per option value (overrides price)
  compareAt?: number;
  lowest30d?: number;
  shape: PlaceholderShape;
  hue: number;
  options: ProductOption[];
  badges?: ProductBadge[];
  outOfStock?: string[];
  rating?: [number, number];
  summary: string;
  ingredients?: string;
  allergens?: string[];
  kcal?: number;
  sugars?: number;
  specs: [string, string][];
  related?: string[];
  glass?: boolean;
}

const specs: Spec[] = [
  { id: "j01", name: "Jabłko Szara Reneta", category: "j-jednoowocowe", price: 9, priceSteps: [9, 19, 59], shape: "bottle", hue: 80, options: [SIZES], badges: ["bestseller", "chilled"], rating: [4.9, 214], summary: "Kwaskowy sok z jednej odmiany jabłek, tłoczony na zimno.", ingredients: "sok z jabłek odmiany Szara Reneta 100%", kcal: 44, sugars: 9.8, specs: [["Owoce", "sady w promieniu 40 km"], ["Pasteryzacja", "nie — tłoczony na zimno, HPP"], ["Termin", "21 dni w lodówce"]], related: ["j02", "j05", "j09"], glass: true },
  { id: "j02", name: "Gruszka Konferencja", category: "j-jednoowocowe", price: 10, priceSteps: [10, 21, 64], shape: "bottle", hue: 60, options: [SIZES], badges: ["chilled"], rating: [4.7, 96], summary: "Gęsty, łagodny sok gruszkowy bez dodatku cukru.", ingredients: "sok z gruszek 100%", kcal: 52, sugars: 11.2, specs: [["Pasteryzacja", "nie — HPP"], ["Termin", "21 dni w lodówce"]], related: ["j01", "j06"], glass: true },
  { id: "j03", name: "Wiśnia Łutówka", category: "j-jednoowocowe", price: 12, priceSteps: [12, 26, 79], compareAt: 14, lowest30d: 13, shape: "bottle", hue: 350, options: [SIZES], badges: ["sale", "chilled"], outOfStock: ["3l"], rating: [4.8, 71], summary: "Intensywnie kwaśna wiśnia — dobra do wody gazowanej.", ingredients: "sok z wiśni 100%", kcal: 50, sugars: 9.1, specs: [["Pasteryzacja", "nie — HPP"], ["Termin", "21 dni w lodówce"]], related: ["j04", "j07"], glass: true },
  { id: "j04", name: "Czarna porzeczka", category: "j-jednoowocowe", price: 13, priceSteps: [13, 28, 85], shape: "bottle", hue: 300, options: [SIZES], badges: ["seasonal", "chilled"], rating: [4.6, 38], summary: "Ciemny, cierpki sok z porzeczek z lipcowego zbioru.", ingredients: "sok z czarnej porzeczki 100%", kcal: 48, sugars: 8.6, specs: [["Sezon", "lipiec–wrzesień"]], related: ["j03"], glass: true },
  { id: "j05", name: "Jabłko–marchew–imbir", category: "j-mieszanki", price: 10, priceSteps: [10, 22, 66], shape: "bottle", hue: 28, options: [SIZES], badges: ["bestseller", "chilled"], rating: [4.8, 167], summary: "Słodycz marchwi, kwas jabłka i ostry finisz imbiru.", ingredients: "sok z jabłek 60%, sok z marchwi 35%, sok z imbiru 5%", kcal: 41, sugars: 8.4, specs: [["Pasteryzacja", "nie — HPP"]], related: ["j01", "j09"], glass: true },
  { id: "j06", name: "Jabłko–mięta–ogórek", category: "j-mieszanki", price: 10, priceSteps: [10, 22, 66], shape: "bottle", hue: 120, options: [SIZES], badges: ["new", "chilled"], rating: [4.5, 22], summary: "Orzeźwiająca, zielona mieszanka na upały.", ingredients: "sok z jabłek 70%, sok z ogórków 28%, mięta 2%", kcal: 33, sugars: 6.9, specs: [["Pasteryzacja", "nie — HPP"]], related: ["j05", "j02"], glass: true },
  { id: "j07", name: "Burak–jabłko–cytryna", category: "j-mieszanki", price: 11, priceSteps: [11, 23, 69], shape: "bottle", hue: 340, options: [SIZES], badges: ["chilled"], rating: [4.4, 49], summary: "Ziemisty burak zrównoważony jabłkiem i cytryną.", ingredients: "sok z jabłek 55%, sok z buraków 40%, sok z cytryn 5%", kcal: 39, sugars: 8.0, specs: [["Pasteryzacja", "nie — HPP"]], related: ["j05", "j03"], glass: true },
  { id: "j08", name: "Pomarańcza–marakuja", category: "j-mieszanki", price: 14, priceSteps: [14, 29, 89], shape: "bottle", hue: 35, options: [SIZES], badges: ["new", "seasonal", "chilled"], rating: [4.7, 12], summary: "Zimowa mieszanka z owoców spoza naszych sadów.", ingredients: "sok z pomarańczy 85%, sok z marakui 15%", kcal: 47, sugars: 9.5, specs: [["Pochodzenie owoców", "Hiszpania, Peru"]], related: ["j05"], glass: true },
  { id: "j09", name: "Shot imbir–cytryna", category: "j-shoty", price: 7, shape: "bottle", hue: 50, options: [], badges: ["bestseller", "chilled"], rating: [4.6, 133], summary: "Ostry shot 60 ml z imbirem i cytryną. Bardzo ostry.", ingredients: "sok z jabłek 50%, sok z imbiru 30%, sok z cytryn 20%", kcal: 38, sugars: 6.0, specs: [["Pojemność", "60 ml"]], related: ["j10", "j05"], glass: true },
  { id: "j10", name: "Shot kurkuma–pomarańcza", category: "j-shoty", price: 7, shape: "bottle", hue: 40, options: [], badges: ["chilled"], rating: [4.3, 41], summary: "Łagodniejszy shot z kurkumą, pomarańczą i szczyptą pieprzu.", ingredients: "sok z pomarańczy 70%, sok z jabłek 20%, sok z kurkumy 9%, pieprz czarny 1%", kcal: 40, sugars: 7.4, specs: [["Pojemność", "60 ml"]], related: ["j09"], glass: true },
  { id: "j11", name: "Zestaw degustacyjny 6 × 250 ml", category: "j-zestawy", price: 59, compareAt: 66, lowest30d: 62, shape: "box", hue: 28, options: [], badges: ["sale", "chilled"], rating: [4.9, 88], summary: "Sześć smaków z aktualnej tłoczni — idealne na start.", specs: [["W zestawie", "6 butelek po 250 ml, smaki sezonowe"]], related: ["j12", "j13"], glass: true },
  { id: "j12", name: "Skrzynka 12 × 750 ml — Twój wybór", category: "j-zestawy", price: 219, shape: "box", hue: 20, options: [], badges: ["chilled"], rating: [4.8, 35], summary: "Wybierasz smaki w kolejnym kroku, skrzynka wraca do nas przy następnej dostawie.", specs: [["W zestawie", "12 butelek po 750 ml"], ["Skrzynka", "zwrotna"]], related: ["j11"], glass: true },
  { id: "j13", name: "Abonament Sad — 6 butelek", category: "j-abonament", price: 119, priceSteps: [119, 119], shape: "box", hue: 140, options: [FREQUENCY], badges: ["new"], rating: [4.9, 27], summary: "Sześć butelek 750 ml dobranych do sezonu. Pauza lub rezygnacja w każdej chwili.", specs: [["Dostawa", "kurier chłodniczy we wtorki"], ["Zobowiązanie", "brak — rezygnacja w panelu klienta"]], related: ["j11", "j12"], glass: true },
];

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function food(s: Spec): FoodInfo | undefined {
  if (!s.ingredients) return undefined;
  const kcal = s.kcal ?? 45;
  return {
    ingredients: s.ingredients,
    allergens: s.allergens ?? [],
    nutritionBasis: "100 ml",
    nutrition: [
      { label: "Wartość energetyczna", value: `${Math.round(kcal * 4.184)} kJ / ${kcal} kcal` },
      { label: "Tłuszcz", value: "0 g" },
      { label: "w tym kwasy tłuszczowe nasycone", value: "0 g" },
      { label: "Węglowodany", value: `${((s.sugars ?? 9) + 1).toFixed(1).replace(".", ",")} g` },
      { label: "w tym cukry", value: `${(s.sugars ?? 9).toFixed(1).replace(".", ",")} g` },
      { label: "Białko", value: "0,3 g" },
      { label: "Sól", value: "0 g" },
    ],
    netQuantity: "zgodnie z wybraną pojemnością",
    storage: "Przechowywać w temperaturze 0–6 °C. Po otwarciu spożyć w ciągu 3 dni. Wstrząsnąć przed otwarciem.",
    producer: "Przykład Tłocznia Sp. z o.o., ul. Przykładowa 1, 00-000 Miasto (dane fikcyjne)",
  };
}

function buildProduct(s: Spec): Product {
  const combos = s.options.length === 0 ? [{}] : s.options[0]!.values.map((v) => ({ [s.options[0]!.code]: v.value }));
  const variants: Variant[] = combos.map((opts: Record<string, string>, i) => {
    const pln = s.priceSteps?.[i] ?? s.price;
    const key = s.options.map((o) => opts[o.code]).join("|");
    const v: Variant = {
      id: `${s.id}-v${i + 1}`,
      sku: `${s.id.toUpperCase()}-${i + 1}`,
      options: opts,
      price: { amount: pln * 100, currency: CUR },
      inStock: !(s.outOfStock ?? []).includes(key),
    };
    if (s.compareAt && i === 0) v.compareAtPrice = { amount: s.compareAt * 100, currency: CUR };
    if (s.lowest30d && i === 0) v.lowestPrice30d = { amount: s.lowest30d * 100, currency: CUR };
    // Returnable glass bottle deposit (PL deposit system); bag-in-box has none.
    if (s.glass && opts["pojemnosc"] !== "3l") v.deposit = { amount: 100, currency: CUR };
    return v;
  });
  const images = [0, 1, 2].map((n) =>
    placeholderImage(n === 0 ? s.name : `${s.name} — ujęcie ${n + 1}`, (s.hue + n * 10) % 360, n === 1 ? "fruit" : s.shape, 800, 1000, true),
  );
  const p: Product = {
    id: s.id,
    slug: slugify(s.name),
    name: s.name,
    summary: s.summary,
    description: `${s.summary} Tłoczymy w małych partiach i butelkujemy tego samego dnia. Zamiast pasteryzacji termicznej stosujemy wysokie ciśnienie (HPP), dlatego sok trzeba trzymać w lodówce.`,
    categoryIds: [s.category],
    images,
    options: s.options,
    variants,
    badges: s.badges ?? [],
    specs: s.specs.map(([label, value]) => ({ label, value })),
    relatedIds: s.related ?? [],
  };
  if (s.rating) p.rating = { average: s.rating[0], count: s.rating[1] };
  const f = food(s);
  if (f) p.foodInfo = f;
  return p;
}

export const products: Product[] = specs.map((s) => buildProduct(s));

for (const c of categories) {
  c.productCount = products.filter((p) => p.categoryIds.includes(c.id)).length;
}

export const pages: ContentPage[] = [
  { slug: "o-nas", title: "O tłoczni", body: "Fikcyjna tłocznia soków używana w danych testowych fabryki. Treść zastępcza." },
  { slug: "dostawa-i-zwroty", title: "Dostawa i zwroty", body: "Soki wysyłamy kurierem chłodniczym we wtorki i czwartki. Odbiór osobisty w tłoczni od poniedziałku do soboty. Produkty łatwo psujące się nie podlegają zwrotowi. Treść zastępcza." },
  { slug: "kontakt", title: "Kontakt", body: "ul. Przykładowa 1, 00-000 Miasto. Treść zastępcza." },
];

export const posts: Post[] = [
  { slug: "dlaczego-hpp", title: "Dlaczego nie pasteryzujemy soków", excerpt: "Wysokie ciśnienie zamiast temperatury — co to zmienia w smaku i trwałości.", publishedAt: "2026-11-04", image: placeholderImage("Tłocznia", 80, "bottles", 800, 560, true) },
  { slug: "kalendarz-owocow", title: "Kalendarz tłoczni", excerpt: "Kiedy wiśnia, kiedy porzeczka, a kiedy jabłka z przechowalni.", publishedAt: "2026-10-12", image: placeholderImage("Owoce sezonowe", 350, "fruit", 800, 560, true) },
  { slug: "mocktaile-na-zime", title: "Trzy mocktaile na zimowe wieczory", excerpt: "Sok, woda gazowana, przyprawy — bez alkoholu i bez syropów.", publishedAt: "2026-09-20", image: placeholderImage("Mocktaile", 20, "bottle", 800, 560, true) },
];
