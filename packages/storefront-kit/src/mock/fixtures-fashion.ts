import type { Category, ContentPage, Post, ProductOption } from "../types.js";
import { buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/** Synthetic fashion catalogue (family `thread`). Fictional brand. Deterministic. */

const SIZES: ProductOption = {
  code: "rozmiar",
  label: "Rozmiar",
  display: "button",
  values: ["XS", "S", "M", "L", "XL"].map((v) => ({ value: v.toLowerCase(), label: v })),
};
const SHOE_SIZES: ProductOption = {
  code: "rozmiar",
  label: "Rozmiar",
  display: "button",
  values: ["37", "38", "39", "40", "41", "42"].map((v) => ({ value: v, label: v })),
};
const color = (...vals: [string, string, string][]): ProductOption => ({
  code: "kolor",
  label: "Kolor",
  display: "swatch",
  values: vals.map(([value, label, swatch]) => ({ value, label, swatch })),
});

const ecru: [string, string, string] = ["ecru", "Ecru", "#efe8da"];
const black: [string, string, string] = ["czarny", "Czarny", "#1f1f1f"];
const navy: [string, string, string] = ["granat", "Granatowy", "#1f2a44"];
const olive: [string, string, string] = ["oliwka", "Oliwkowy", "#6b6b3a"];
const rust: [string, string, string] = ["rdza", "Rdzawy", "#a4492b"];
const denim: [string, string, string] = ["denim", "Jasny denim", "#8ea7c4"];

export const categories: Category[] = [
  { id: "f-kobiety", slug: "kobiety", name: "Kobiety", description: "Nowa kolekcja: len, wełna merino i denim z recyklingu.", productCount: 0, image: placeholderImage("Kobiety", 20, "dress", 800, 1000) },
  { id: "f-mezczyzni", slug: "mezczyzni", name: "Mężczyźni", description: "Bazowe koszule, swetry i spodnie na każdy dzień.", productCount: 0, image: placeholderImage("Mężczyźni", 215, "shirt", 800, 1000) },
  { id: "f-buty", slug: "buty", name: "Buty", description: "Skórzane trampki i botki szyte w Polsce.", productCount: 0, image: placeholderImage("Buty", 30, "shoe", 800, 1000) },
  { id: "f-dodatki", slug: "dodatki", name: "Dodatki", description: "Torby, paski i szaliki.", productCount: 0, image: placeholderImage("Dodatki", 15, "bag", 800, 1000) },
];

const brand = (v: string, l: string): [string, string, string, string] => ["linia", "Linia", v, l];
const material = (v: string, l: string): [string, string, string, string] => ["material", "Materiał", v, l];

const specs: FixtureSpec[] = [
  { id: "f01", name: "Sukienka lniana Wrzos", category: "f-kobiety", price: 329, options: [color(ecru, olive, rust), SIZES], shape: "dress", hue: 30, badges: ["new"], outOfStock: ["rust|xs", "ecru|xl"].map((k) => k.replace("rust", "rdza")), rating: [4.7, 58], summary: "Luźna sukienka midi z lnu, wiązana w talii.", specs: [["Skład", "100% len"], ["Długość", "118 cm (rozmiar M)"], ["Modelka", "175 cm, nosi rozmiar S"], ["Pielęgnacja", "pranie 30°C, nie suszyć w suszarce"]], related: ["f02", "f07", "f10"], attributes: [brand("lato", "Lato 2026"), material("len", "Len")] },
  { id: "f02", name: "Koszula oversize Fala", category: "f-kobiety", price: 249, compareAt: 289, lowest30d: 269, options: [color(ecru, denim, black), SIZES], shape: "shirt", hue: 210, badges: ["sale"], rating: [4.5, 41], summary: "Koszula z bawełny organicznej o luźnym kroju.", specs: [["Skład", "100% bawełna organiczna"], ["Krój", "oversize"]], related: ["f01", "f03"], attributes: [brand("baza", "Baza"), material("bawelna", "Bawełna organiczna")] },
  { id: "f03", name: "Sweter merino Mgła", category: "f-kobiety", price: 389, options: [color(ecru, navy, olive), SIZES], shape: "shirt", hue: 200, badges: ["bestseller"], rating: [4.9, 112], summary: "Cienki sweter z wełny merino, który nie gryzie.", specs: [["Skład", "100% wełna merino 18,5 mikrona"]], related: ["f02", "f08"], attributes: [brand("baza", "Baza"), material("merino", "Wełna merino")] },
  { id: "f04", name: "Jeansy z prostą nogawką Rzeka", category: "f-kobiety", price: 299, options: [color(denim, navy), SIZES], shape: "dress", hue: 220, rating: [4.4, 77], summary: "Wysoki stan, prosta nogawka, denim z recyklingu.", specs: [["Skład", "80% bawełna z recyklingu, 20% bawełna"]], related: ["f02"], attributes: [brand("baza", "Baza"), material("denim", "Denim")] },
  { id: "f05", name: "Koszula lniana Port", category: "f-mezczyzni", price: 279, options: [color(ecru, navy, olive), SIZES], shape: "shirt", hue: 40, badges: ["new"], rating: [4.6, 33], summary: "Koszula z lnu z kołnierzykiem button-down.", specs: [["Skład", "100% len"]], related: ["f06", "f09"], attributes: [brand("lato", "Lato 2026"), material("len", "Len")] },
  { id: "f06", name: "Sweter z golfem Dym", category: "f-mezczyzni", price: 419, options: [color(black, navy, ecru), SIZES], shape: "shirt", hue: 230, badges: ["bestseller"], rating: [4.8, 64], summary: "Gruby golf z wełny merino i kaszmiru.", specs: [["Skład", "90% wełna merino, 10% kaszmir"]], related: ["f05"], attributes: [brand("baza", "Baza"), material("merino", "Wełna merino")] },
  { id: "f07", name: "Spodnie chino Szuwar", category: "f-mezczyzni", price: 259, compareAt: 299, lowest30d: 279, options: [color(olive, navy, ecru), SIZES], shape: "dress", hue: 60, badges: ["sale"], rating: [4.3, 29], summary: "Spodnie chino z bawełny z dodatkiem elastanu.", specs: [["Skład", "97% bawełna, 3% elastan"]], related: ["f05", "f06"], attributes: [brand("baza", "Baza"), material("bawelna", "Bawełna organiczna")] },
  { id: "f08", name: "Trampki skórzane Kamień", category: "f-buty", price: 459, options: [color(ecru, black), SHOE_SIZES], shape: "shoe", hue: 35, badges: ["bestseller"], outOfStock: ["czarny|42"], rating: [4.7, 91], summary: "Minimalistyczne trampki z licowej skóry, szyte w Polsce.", specs: [["Wierzch", "skóra licowa"], ["Podeszwa", "kauczuk naturalny"], ["Rozmiarówka", "zgodna z rozmiarem; przy szerokiej stopie o pół numeru większe"]], related: ["f09"], attributes: [brand("baza", "Baza"), material("skora", "Skóra")] },
  { id: "f09", name: "Botki sztyblety Brzeg", category: "f-buty", price: 599, options: [color(black, rust), SHOE_SIZES], shape: "shoe", hue: 20, badges: ["new"], rating: [4.6, 18], summary: "Sztyblety z gumką, skóra zamszowa.", specs: [["Wierzch", "zamsz"]], related: ["f08"], attributes: [brand("zima", "Zima 2026"), material("skora", "Skóra")] },
  { id: "f10", name: "Torba shopper Żagiel", category: "f-dodatki", price: 189, options: [color(ecru, black, olive)], shape: "bag", hue: 45, rating: [4.8, 140], summary: "Duża torba z grubego płótna z wewnętrzną kieszenią.", specs: [["Wymiary", "40 × 38 × 12 cm"]], related: ["f01"], attributes: [brand("baza", "Baza"), material("bawelna", "Bawełna organiczna")] },
  { id: "f11", name: "Szalik merino Szron", category: "f-dodatki", price: 149, options: [color(navy, rust, ecru)], shape: "bag", hue: 10, badges: ["new"], rating: [4.5, 12], summary: "Lekki szalik z wełny merino.", specs: [["Wymiary", "180 × 30 cm"]], related: ["f03"], attributes: [brand("zima", "Zima 2026"), material("merino", "Wełna merino")] },
  { id: "f12", name: "Pasek skórzany Klamra", category: "f-dodatki", price: 129, options: [color(black, rust)], shape: "bag", hue: 25, rating: [4.4, 22], summary: "Pasek z mosiężną klamrą.", specs: [["Szerokość", "3 cm"]], related: ["f07"], attributes: [brand("baza", "Baza"), material("skora", "Skóra")] },
];

export const products = specs.map((s) => buildFixtureProduct({ ...s, extraShapes: ["scene", s.shape] }, "PLN"));
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "o-nas", title: "O marce", body: "Fikcyjna marka odzieżowa używana w danych testowych fabryki. Treść zastępcza." },
  { slug: "dostawa-i-zwroty", title: "Dostawa i zwroty", body: "Darmowa dostawa od 300 zł. 30 dni na zwrot, darmowa wymiana rozmiaru. Treść zastępcza." },
  { slug: "tabela-rozmiarow", title: "Tabela rozmiarów", body: "XS: biust 80–84 cm · S: 85–89 cm · M: 90–94 cm · L: 95–100 cm · XL: 101–106 cm. Treść zastępcza." },
  { slug: "kontakt", title: "Kontakt", body: "ul. Przykładowa 1, 00-000 Miasto. Treść zastępcza." },
];

export const posts: Post[] = [
  { slug: "jak-prac-len", title: "Jak prać len, żeby służył latami", excerpt: "Temperatura, wirowanie i prasowanie — krótka instrukcja.", publishedAt: "2026-10-20", image: placeholderImage("Len", 30, "dress", 800, 560) },
  { slug: "kapsulowa-szafa", title: "Szafa kapsułowa na jesień", excerpt: "Dwanaście rzeczy, sto zestawów.", publishedAt: "2026-09-30", image: placeholderImage("Szafa kapsułowa", 210, "shirt", 800, 560) },
  { slug: "denim-z-recyklingu", title: "Denim z recyklingu — skąd się bierze", excerpt: "Od starych jeansów do nowej przędzy.", publishedAt: "2026-09-02", image: placeholderImage("Denim", 220, "dress", 800, 560) },
];
