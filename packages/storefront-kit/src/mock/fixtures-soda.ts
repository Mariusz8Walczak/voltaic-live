import type { Category, ContentPage, FoodInfo, Post, ProductOption } from "../types.js";
import { buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/** Synthetic craft lemonade + syrup catalogue (family `press`, preset press-soda). Non-alcoholic only. Nutrition illustrative. */

const PRODUCER = "Przykład Lemoniadownia Sp. z o.o., ul. Przykładowa 1, 00-000 Miasto (dane fikcyjne)";

function food(ingredients: string, kcal: number, sugars: number, basis: "100 ml" | "100 g", net: string, storage: string): FoodInfo {
  const f = (n: number) => n.toFixed(1).replace(".", ",");
  return {
    ingredients,
    allergens: [],
    nutritionBasis: basis,
    nutrition: [
      { label: "Wartość energetyczna", value: `${Math.round(kcal * 4.184)} kJ / ${kcal} kcal` },
      { label: "Tłuszcz", value: "0 g" },
      { label: "w tym kwasy tłuszczowe nasycone", value: "0 g" },
      { label: "Węglowodany", value: `${f(sugars + 0.2)} g` },
      { label: "w tym cukry", value: `${f(sugars)} g` },
      { label: "Białko", value: "0 g" },
      { label: "Sól", value: "0 g" },
    ],
    netQuantity: net,
    storage,
    producer: PRODUCER,
  };
}

const PACK: ProductOption = {
  code: "opakowanie",
  label: "Opakowanie",
  display: "button",
  values: [
    { value: "1x330", label: "1 × 330 ml" },
    { value: "6x330", label: "6 × 330 ml" },
    { value: "12x330", label: "12 × 330 ml" },
  ],
};
const packPrice = (single: number) => (o: Record<string, string>) =>
  ({ "1x330": single, "6x330": Math.round(single * 6 * 0.92), "12x330": Math.round(single * 12 * 0.85) })[o["opakowanie"]!] ?? single;
/** PL deposit system: 0.50 PLN per glass bottle. */
const packDeposit = (o: Record<string, string>) => ({ "1x330": 0.5, "6x330": 3, "12x330": 6 })[o["opakowanie"]!] ?? 0.5;

export const categories: Category[] = [
  { id: "s-lemoniady", slug: "lemoniady", name: "Lemoniady", description: "Gazowane lemoniady na owocach i ziołach, mniej cukru niż w klasycznych napojach.", productCount: 0, image: placeholderImage("Lemoniady", 50, "bottles", 800, 800, true) },
  { id: "s-syropy", slug: "syropy", name: "Syropy", description: "Syropy do wody, herbaty i deserów.", productCount: 0, image: placeholderImage("Syropy", 340, "bottle", 800, 800, true) },
  { id: "s-zestawy", slug: "zestawy", name: "Zestawy", description: "Mieszane skrzynki do spróbowania.", productCount: 0, image: placeholderImage("Zestawy", 20, "box", 800, 800, true) },
];

const smak = (v: string, l: string): [string, string, string, string] => ["smak", "Profil smaku", v, l];

const specs: FixtureSpec[] = [
  { id: "s01", name: "Lemoniada cytryna–bazylia", category: "s-lemoniady", price: 7, priceFor: packPrice(7), options: [PACK], deposit: packDeposit, shape: "bottle", hue: 70, vivid: true, badges: ["bestseller"], rating: [4.8, 190], summary: "Kwaśna cytryna i świeża bazylia, delikatnie gazowana.", specs: [["Słodzenie", "cukier trzcinowy, 5 g / 100 ml"], ["Gazowanie", "średnie"]], related: ["s02", "s03"], attributes: [smak("kwasny", "Kwaśny")], foodInfo: food("woda gazowana, sok z cytryn 8%, cukier trzcinowy, bazylia 0,5%", 22, 5, "100 ml", "330 ml w opakowaniu jednostkowym", "Przechowywać w chłodnym miejscu. Po otwarciu przechowywać w lodówce.") },
  { id: "s02", name: "Lemoniada rabarbar–truskawka", category: "s-lemoniady", price: 7, priceFor: packPrice(7), options: [PACK], deposit: packDeposit, shape: "bottle", hue: 350, vivid: true, badges: ["seasonal"], rating: [4.7, 84], summary: "Wiosenna lemoniada z rabarbarem i truskawką.", specs: [["Słodzenie", "cukier trzcinowy, 5,5 g / 100 ml"]], related: ["s01"], attributes: [smak("owocowy", "Owocowy")], foodInfo: food("woda gazowana, sok z rabarbaru 6%, przecier truskawkowy 4%, cukier trzcinowy", 24, 5.5, "100 ml", "330 ml w opakowaniu jednostkowym", "Przechowywać w chłodnym miejscu.") },
  { id: "s03", name: "Tonik ziołowy bez cukru", category: "s-lemoniady", price: 8, priceFor: packPrice(8), options: [PACK], deposit: packDeposit, shape: "bottle", hue: 160, vivid: true, badges: ["new"], rating: [4.4, 31], summary: "Wytrawny tonik z goryczką, słodzony erytrytolem.", specs: [["Słodzenie", "erytrytol, 0 g cukru"]], related: ["s01"], attributes: [smak("wytrawny", "Wytrawny")], foodInfo: food("woda gazowana, erytrytol, sok z cytryn 2%, ekstrakt z piołunu, chinina", 2, 0, "100 ml", "330 ml w opakowaniu jednostkowym", "Przechowywać w chłodnym miejscu.") },
  { id: "s04", name: "Syrop malinowy 500 ml", category: "s-syropy", price: 29, compareAt: 34, lowest30d: 31, deposit: 0.5, shape: "bottle", hue: 345, vivid: true, badges: ["sale", "bestseller"], rating: [4.9, 260], summary: "60% soku z malin. Rozcieńczyć 1:7 z wodą.", specs: [["Rozcieńczenie", "1:7"], ["Wydajność", "ok. 4 l napoju"]], related: ["s05"], attributes: [smak("owocowy", "Owocowy")], foodInfo: food("sok z malin 60%, cukier", 255, 62, "100 ml", "500 ml", "Po otwarciu przechowywać w lodówce do 4 tygodni.") },
  { id: "s05", name: "Syrop z kwiatów czarnego bzu 500 ml", category: "s-syropy", price: 27, deposit: 0.5, shape: "bottle", hue: 55, vivid: true, badges: ["seasonal"], rating: [4.7, 112], summary: "Kwiatowy, cytrusowy, zbierany w czerwcu.", specs: [["Rozcieńczenie", "1:8"]], related: ["s04"], attributes: [smak("kwiatowy", "Kwiatowy")], foodInfo: food("cukier, woda, kwiaty czarnego bzu 4%, sok z cytryn", 240, 58, "100 ml", "500 ml", "Po otwarciu przechowywać w lodówce do 4 tygodni.") },
  { id: "s06", name: "Skrzynka degustacyjna 12 × 330 ml", category: "s-zestawy", price: 72, deposit: 6, shape: "box", hue: 30, vivid: true, badges: ["bestseller"], rating: [4.8, 66], summary: "Po 4 butelki z każdej lemoniady.", specs: [["W zestawie", "12 butelek, 3 smaki"]], related: ["s01", "s02", "s03"], attributes: [smak("mix", "Mieszany")] },
];

export const products = specs.map((s) => buildFixtureProduct({ ...s, extraShapes: ["bottles", s.shape] }, "PLN"));
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "o-nas", title: "O lemoniadowni", body: "Fikcyjna lemoniadownia używana w danych testowych fabryki. Produkujemy wyłącznie napoje bezalkoholowe. Treść zastępcza." },
  { slug: "dostawa-i-zwroty", title: "Dostawa i kaucja", body: "Kurier lub paczkomat (do 6 butelek). Kaucja 0,50 zł za butelkę, zwrot w sklepach partnerskich. Treść zastępcza." },
  { slug: "kontakt", title: "Kontakt", body: "ul. Przykładowa 1, 00-000 Miasto. Treść zastępcza." },
];

export const posts: Post[] = [
  { slug: "mocktaile-na-lato", title: "Pięć mocktaili z naszych syropów", excerpt: "Bez alkoholu, za to z lodem i ziołami.", publishedAt: "2026-11-20", image: placeholderImage("Mocktaile", 345, "bottles", 800, 560, true) },
  { slug: "ile-cukru", title: "Ile cukru jest w lemoniadzie", excerpt: "Porównujemy z klasycznymi napojami.", publishedAt: "2026-10-12", image: placeholderImage("Cukier", 50, "bottle", 800, 560, true) },
  { slug: "kaucja-jak-dziala", title: "System kaucyjny — jak oddać butelkę", excerpt: "Gdzie, ile i za co.", publishedAt: "2026-09-08", image: placeholderImage("Butelki zwrotne", 160, "bottles", 800, 560, true) },
];
