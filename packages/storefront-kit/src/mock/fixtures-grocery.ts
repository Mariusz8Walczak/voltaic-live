import type { Category, ContentPage, FoodInfo, Post } from "../types.js";
import { buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/** Synthetic fresh-food catalogue (family `harvest`). Fictional farm shop. Nutrition values illustrative. Deterministic. */

const PRODUCER = "Przykład Gospodarstwo, ul. Przykładowa 1, 00-000 Miasto (dane fikcyjne)";

function food(ingredients: string, allergens: string[], kcal: number, net: string, storage: string): FoodInfo {
  return {
    ingredients,
    allergens,
    nutritionBasis: "100 g",
    nutrition: [
      { label: "Wartość energetyczna", value: `${Math.round(kcal * 4.184)} kJ / ${kcal} kcal` },
      { label: "Tłuszcz", value: "—" },
      { label: "w tym kwasy tłuszczowe nasycone", value: "—" },
      { label: "Węglowodany", value: "—" },
      { label: "w tym cukry", value: "—" },
      { label: "Białko", value: "—" },
      { label: "Sól", value: "—" },
    ],
    netQuantity: net,
    storage,
    producer: PRODUCER,
  };
}

export const categories: Category[] = [
  { id: "g-warzywa", slug: "warzywa", name: "Warzywa", description: "Z pola na stół w 24 godziny.", productCount: 0, image: placeholderImage("Warzywa", 100, "basket", 800, 800, true) },
  { id: "g-owoce", slug: "owoce", name: "Owoce", description: "Sezonowe owoce z polskich sadów.", productCount: 0, image: placeholderImage("Owoce", 10, "fruit", 800, 800, true) },
  { id: "g-pieczywo", slug: "pieczywo", name: "Pieczywo", description: "Chleb na zakwasie pieczony rano.", productCount: 0, image: placeholderImage("Pieczywo", 35, "loaf", 800, 800, true) },
  { id: "g-nabial", slug: "nabial", name: "Nabiał", description: "Mleko, sery i jogurty z małych mleczarni.", productCount: 0, image: placeholderImage("Nabiał", 200, "bottle", 800, 800, true) },
  { id: "g-skrzynki", slug: "skrzynki", name: "Skrzynki", description: "Gotowe zestawy na tydzień.", productCount: 0, image: placeholderImage("Skrzynki", 90, "box", 800, 800, true) },
];

const bio = (v: boolean): [string, string, string, string] => ["certyfikat", "Certyfikat", v ? "eko" : "konwencjonalne", v ? "Ekologiczne" : "Konwencjonalne"];
const origin = (v: string, l: string): [string, string, string, string] => ["pochodzenie", "Pochodzenie", v, l];

const specs: FixtureSpec[] = [
  { id: "g01", name: "Pomidory malinowe", category: "g-warzywa", price: 8.9, measure: { size: 0.5, unit: "kg" }, shape: "fruit", hue: 355, vivid: true, badges: ["seasonal"], rating: [4.8, 120], summary: "Opakowanie 500 g. Mięsiste, słodkie, z gruntu.", specs: [["Waga", "500 g"], ["Klasa", "I"]], related: ["g02", "g08"], attributes: [bio(false), origin("pl", "Polska")] },
  { id: "g02", name: "Ogórki gruntowe", category: "g-warzywa", price: 6.5, measure: { size: 1, unit: "kg" }, shape: "fruit", hue: 110, vivid: true, rating: [4.6, 64], summary: "1 kg, chrupiące, do kiszenia i na kanapki.", specs: [["Waga", "1 kg"]], related: ["g01"], attributes: [bio(false), origin("pl", "Polska")] },
  { id: "g03", name: "Marchew ekologiczna", category: "g-warzywa", price: 7.9, measure: { size: 1, unit: "kg" }, shape: "fruit", hue: 28, vivid: true, badges: ["bestseller"], rating: [4.7, 88], summary: "1 kg, z certyfikatem rolnictwa ekologicznego.", specs: [["Waga", "1 kg"], ["Certyfikat", "PL-EKO-00 (fikcyjny)"]], related: ["g02"], attributes: [bio(true), origin("pl", "Polska")] },
  { id: "g04", name: "Jabłka Ligol", category: "g-owoce", price: 5.9, measure: { size: 1, unit: "kg" }, shape: "fruit", hue: 5, vivid: true, badges: ["bestseller"], rating: [4.8, 210], summary: "1 kg, słodko-kwaśne, prosto z przechowalni.", specs: [["Waga", "1 kg"]], related: ["g05", "g10"], attributes: [bio(false), origin("pl", "Polska")] },
  { id: "g05", name: "Gruszki Konferencja", category: "g-owoce", price: 8.5, compareAt: 9.9, lowest30d: 9.2, measure: { size: 1, unit: "kg" }, shape: "fruit", hue: 65, vivid: true, badges: ["sale"], rating: [4.5, 41], summary: "1 kg, dojrzewają w temperaturze pokojowej.", specs: [["Waga", "1 kg"]], related: ["g04"], attributes: [bio(false), origin("pl", "Polska")] },
  { id: "g06", name: "Borówki amerykańskie", category: "g-owoce", price: 14.9, measure: { size: 0.25, unit: "kg" }, shape: "fruit", hue: 235, vivid: true, badges: ["seasonal", "new"], rating: [4.9, 57], summary: "Opakowanie 250 g.", specs: [["Waga", "250 g"]], related: ["g04"], attributes: [bio(true), origin("pl", "Polska")] },
  { id: "g07", name: "Chleb żytni na zakwasie", category: "g-pieczywo", price: 14, measure: { size: 0.8, unit: "kg" }, shape: "loaf", hue: 30, vivid: true, badges: ["bestseller"], rating: [4.9, 302], summary: "800 g, mąka żytnia typ 2000, zakwas, woda, sól.", specs: [["Waga", "800 g"], ["Wypiek", "codziennie o 5:00"]], related: ["g08", "g09"], attributes: [bio(true), origin("pl", "Polska")], foodInfo: food("mąka żytnia typ 2000 (z glutenem), woda, zakwas żytni, sól", ["żytnia", "glutenem"], 220, "800 g", "Przechowywać w suchym miejscu. Najlepiej spożyć w ciągu 5 dni.") },
  { id: "g08", name: "Masło ekstra 82%", category: "g-nabial", price: 9.9, measure: { size: 0.2, unit: "kg" }, shape: "box", hue: 50, vivid: true, rating: [4.7, 95], summary: "Kostka 200 g z mleczarni spółdzielczej.", specs: [["Waga", "200 g"]], related: ["g07"], attributes: [bio(false), origin("pl", "Polska")], foodInfo: food("śmietanka (z mleka)", ["mleka"], 740, "200 g", "Przechowywać w temperaturze 2–8 °C.") },
  { id: "g09", name: "Twaróg półtłusty", category: "g-nabial", price: 7.5, measure: { size: 0.25, unit: "kg" }, shape: "box", hue: 45, vivid: true, badges: ["new"], rating: [4.6, 38], summary: "250 g, klinek z małej mleczarni.", specs: [["Waga", "250 g"]], related: ["g07", "g08"], attributes: [bio(false), origin("pl", "Polska")], foodInfo: food("mleko pasteryzowane, kultury bakterii fermentacji mlekowej", ["mleko"], 130, "250 g", "Przechowywać w temperaturze 2–6 °C.") },
  { id: "g10", name: "Skrzynka warzywno-owocowa M", category: "g-skrzynki", price: 89, shape: "basket", hue: 95, vivid: true, badges: ["bestseller"], rating: [4.8, 176], summary: "Ok. 7 kg sezonowych warzyw i owoców dla 2–3 osób na tydzień.", specs: [["Waga", "ok. 7 kg"], ["Skład", "zmienny, zależny od sezonu — lista w mailu dzień przed dostawą"]], related: ["g11", "g04"], attributes: [bio(false), origin("pl", "Polska")] },
  { id: "g11", name: "Skrzynka eko L", category: "g-skrzynki", price: 139, shape: "basket", hue: 120, vivid: true, badges: ["new"], rating: [4.7, 52], summary: "Ok. 10 kg wyłącznie certyfikowanych produktów ekologicznych.", specs: [["Waga", "ok. 10 kg"]], related: ["g10"], attributes: [bio(true), origin("pl", "Polska")] },
];

export const products = specs.map((s) => buildFixtureProduct({ ...s, extraShapes: ["basket", s.shape] }, "PLN"));
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "o-nas", title: "O gospodarstwie", body: "Fikcyjne gospodarstwo używane w danych testowych fabryki. Treść zastępcza." },
  { slug: "dostawa-i-zwroty", title: "Dostawa", body: "Dowozimy własnym transportem w wybranym oknie czasowym, minimalne zamówienie 60 zł. Odbiór osobisty w sklepie przy gospodarstwie. Treść zastępcza." },
  { slug: "kontakt", title: "Kontakt", body: "ul. Przykładowa 1, 00-000 Miasto. Treść zastępcza." },
];

export const posts: Post[] = [
  { slug: "co-w-sezonie", title: "Co jest teraz w sezonie", excerpt: "Grudzień: kapusta, korzeniowe, jabłka z przechowalni.", publishedAt: "2026-12-01", image: placeholderImage("Sezon", 100, "basket", 800, 560, true) },
  { slug: "zakwas-od-zera", title: "Zakwas żytni od zera", excerpt: "Mąka, woda i pięć dni cierpliwości.", publishedAt: "2026-11-05", image: placeholderImage("Zakwas", 30, "loaf", 800, 560, true) },
  { slug: "jak-przechowywac-warzywa", title: "Jak przechowywać warzywa zimą", excerpt: "Piwnica, lodówka czy balkon?", publishedAt: "2026-10-18", image: placeholderImage("Warzywa", 28, "fruit", 800, 560, true) },
];
