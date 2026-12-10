import type { Category, ContentPage, FoodInfo, Post, ProductOption } from "../types.js";
import { buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/**
 * Synthetic herbal tea catalogue (family `remedy`, preset remedy-herbal).
 * Herbal teas are sold as FOOD: no health claims (EU 1924/2006 - botanical claims are not authorised),
 * copy describes taste and use only. No CBD/hemp products (out of factory scope, 2026-12-08).
 */

const PRODUCER = "Przykład Zielarnia Sp. z o.o., ul. Przykładowa 1, 00-000 Miasto (dane fikcyjne)";

function tea(ingredients: string, net: string): FoodInfo {
  return {
    ingredients,
    allergens: [],
    nutritionBasis: "100 ml",
    nutrition: [
      { label: "Wartość energetyczna", value: "4 kJ / 1 kcal" },
      { label: "Tłuszcz", value: "0 g" },
      { label: "w tym kwasy tłuszczowe nasycone", value: "0 g" },
      { label: "Węglowodany", value: "0,2 g" },
      { label: "w tym cukry", value: "0 g" },
      { label: "Białko", value: "0 g" },
      { label: "Sól", value: "0 g" },
    ],
    netQuantity: net,
    storage: "Przechowywać w suchym, ciemnym miejscu, w szczelnie zamkniętym opakowaniu.",
    producer: PRODUCER,
  };
}

const WEIGHT: ProductOption = {
  code: "waga",
  label: "Opakowanie",
  display: "button",
  values: [
    { value: "50g", label: "50 g" },
    { value: "100g", label: "100 g" },
    { value: "250g", label: "250 g" },
  ],
};
const grams = (o: Record<string, string>) => ({ "50g": 0.05, "100g": 0.1, "250g": 0.25 })[o["waga"]!] ?? 0.1;
const weightPrice = (per50: number) => (o: Record<string, string>) => ({ "50g": per50, "100g": Math.round(per50 * 1.8), "250g": Math.round(per50 * 4) })[o["waga"]!] ?? per50;

export const categories: Category[] = [
  { id: "h-herbaty", slug: "herbaty-ziolowe", name: "Herbaty ziołowe", description: "Mieszanki ziół do parzenia, susz liściasty.", productCount: 0, image: placeholderImage("Herbaty ziołowe", 110, "box", 800, 800) },
  { id: "h-pojedyncze", slug: "ziola-pojedyncze", name: "Zioła pojedyncze", description: "Jedno zioło, jedno pochodzenie.", productCount: 0, image: placeholderImage("Zioła pojedyncze", 95, "vase", 800, 800) },
  { id: "h-akcesoria", slug: "akcesoria", name: "Akcesoria", description: "Zaparzacze, puszki i dzbanki.", productCount: 0, image: placeholderImage("Akcesoria", 30, "vase", 800, 800) },
];

const pochodzenie = (v: string, l: string): [string, string, string, string] => ["pochodzenie", "Pochodzenie", v, l];
const cert = (eko: boolean): [string, string, string, string] => ["certyfikat", "Certyfikat", eko ? "eko" : "konwencjonalne", eko ? "Ekologiczne" : "Konwencjonalne"];

const specs: FixtureSpec[] = [
  { id: "h01", name: "Mieszanka Wieczorna", category: "h-herbaty", price: 18, priceFor: weightPrice(18), options: [WEIGHT], shape: "box", hue: 260, badges: ["bestseller"], rating: [4.8, 154], summary: "Melisa, lawenda i rumianek — łagodna, kwiatowa mieszanka na wieczór.", specs: [["Parzenie", "1 łyżeczka na 250 ml, 95 °C, 5–7 min"], ["Smak", "kwiatowy, miodowy"]], related: ["h02", "h04"], attributes: [pochodzenie("pl", "Polska"), cert(true)], foodInfo: tea("melisa 50%, rumianek 30%, kwiat lawendy 20%", "zgodnie z wybranym opakowaniem") },
  { id: "h02", name: "Mieszanka Poranna", category: "h-herbaty", price: 18, priceFor: weightPrice(18), options: [WEIGHT], shape: "box", hue: 50, badges: ["new"], rating: [4.6, 48], summary: "Mięta, trawa cytrynowa i skórka pomarańczy — rześka i cytrusowa.", specs: [["Parzenie", "1 łyżeczka na 250 ml, 95 °C, 4–5 min"]], related: ["h01", "h03"], attributes: [pochodzenie("pl", "Polska"), cert(false)], foodInfo: tea("mięta pieprzowa 45%, trawa cytrynowa 35%, skórka pomarańczy 20%", "zgodnie z wybranym opakowaniem") },
  { id: "h03", name: "Mięta pieprzowa", category: "h-pojedyncze", price: 12, priceFor: weightPrice(12), options: [WEIGHT], shape: "vase", hue: 140, badges: ["bestseller"], rating: [4.9, 302], summary: "Cięty liść mięty z upraw na Lubelszczyźnie.", specs: [["Parzenie", "95 °C, 5 min"]], related: ["h02"], attributes: [pochodzenie("pl", "Polska"), cert(true)], foodInfo: tea("liść mięty pieprzowej 100%", "zgodnie z wybranym opakowaniem") },
  { id: "h04", name: "Rumianek koszyczek", category: "h-pojedyncze", price: 11, priceFor: weightPrice(11), compareAt: 13, lowest30d: 12, options: [WEIGHT], shape: "vase", hue: 55, badges: ["sale"], rating: [4.7, 97], summary: "Całe koszyczki rumianku — miodowy, łagodny napar.", specs: [["Parzenie", "95 °C, 5–8 min"]], related: ["h01"], attributes: [pochodzenie("pl", "Polska"), cert(false)], foodInfo: tea("koszyczek rumianku 100%", "zgodnie z wybranym opakowaniem") },
  { id: "h05", name: "Pokrzywa liść", category: "h-pojedyncze", price: 9, priceFor: weightPrice(9), options: [WEIGHT], shape: "vase", hue: 100, badges: ["seasonal"], rating: [4.4, 39], summary: "Majowy zbiór, ziemisty, trawiasty smak.", specs: [["Parzenie", "95 °C, 5–10 min"]], related: ["h03"], attributes: [pochodzenie("pl", "Polska"), cert(true)], foodInfo: tea("liść pokrzywy 100%", "zgodnie z wybranym opakowaniem") },
  { id: "h06", name: "Zaparzacz ze stali", category: "h-akcesoria", price: 39, shape: "vase", hue: 210, rating: [4.6, 71], summary: "Duży koszyk do kubka i dzbanka, drobna siateczka.", specs: [["Materiał", "stal nierdzewna 304"], ["Średnica", "7,5 cm"]], related: ["h01"], attributes: [pochodzenie("inne", "Import"), cert(false)] },
];

// Loose herbs are sold by weight: show price per 100 g.
export const products = specs.map((s) => {
  const p = buildFixtureProduct({ ...s, extraShapes: ["scene", s.shape] }, "PLN");
  if (s.options?.[0] === WEIGHT) {
    for (const v of p.variants) {
      const kg = grams(v.options);
      v.unitPrice = { price: { amount: Math.round(v.price.amount * (0.1 / kg)), currency: "PLN" }, unit: "100 g" };
    }
  }
  return p;
});
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "o-nas", title: "O zielarni", body: "Fikcyjna zielarnia używana w danych testowych fabryki. Herbaty ziołowe sprzedajemy jako żywność — bez obietnic zdrowotnych. Treść zastępcza." },
  { slug: "dostawa-i-zwroty", title: "Dostawa i zwroty", body: "Paczkomat lub kurier, darmowa dostawa od 120 zł. Zwrot nieotwartych opakowań w 14 dni. Treść zastępcza." },
  { slug: "kontakt", title: "Kontakt", body: "ul. Przykładowa 1, 00-000 Miasto. Treść zastępcza." },
];

export const posts: Post[] = [
  { slug: "jak-parzyc-ziola", title: "Jak parzyć zioła, żeby nie były gorzkie", excerpt: "Temperatura, czas i ilość suszu.", publishedAt: "2026-11-15", image: placeholderImage("Parzenie", 110, "vase", 800, 560) },
  { slug: "skad-mieta", title: "Skąd bierzemy miętę", excerpt: "Wizyta u plantatora na Lubelszczyźnie.", publishedAt: "2026-10-05", image: placeholderImage("Mięta", 140, "vase", 800, 560) },
  { slug: "przechowywanie-ziol", title: "Jak przechowywać susz", excerpt: "Szkło, puszka czy papier?", publishedAt: "2026-09-01", image: placeholderImage("Susz", 60, "box", 800, 560) },
];
