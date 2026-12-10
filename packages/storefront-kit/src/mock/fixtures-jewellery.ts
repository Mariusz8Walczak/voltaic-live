import type { Category, ContentPage, Post, ProductOption } from "../types.js";
import { buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/** Synthetic jewellery catalogue (family `lumen`). Fictional atelier. Deterministic. */

const METAL: ProductOption = {
  code: "metal",
  label: "Metal",
  display: "swatch",
  values: [
    { value: "srebro", label: "Srebro 925", swatch: "#cfd2d6" },
    { value: "zloto-14k", label: "Złoto 14 k", swatch: "#d4a64a" },
    { value: "zloto-rozowe", label: "Różowe złoto 14 k", swatch: "#d9a08b" },
  ],
};
const RING: ProductOption = {
  code: "rozmiar",
  label: "Rozmiar pierścionka",
  display: "select",
  values: ["10", "11", "12", "13", "14", "15", "16"].map((v) => ({ value: v, label: v })),
};
const LENGTH: ProductOption = {
  code: "dlugosc",
  label: "Długość łańcuszka",
  display: "button",
  values: ["40 cm", "45 cm", "50 cm"].map((v) => ({ value: v.replace(" ", ""), label: v })),
};

/** Gold costs ~3.2x silver in this fictional price list. */
const metalPrice = (silver: number) => (o: Record<string, string>) => (o["metal"] === "srebro" ? silver : Math.round(silver * 3.2 / 10) * 10);

export const categories: Category[] = [
  { id: "l-pierscionki", slug: "pierscionki", name: "Pierścionki", description: "Obrączki, pierścionki zaręczynowe i sygnety.", productCount: 0, image: placeholderImage("Pierścionki", 40, "ring", 800, 1000) },
  { id: "l-naszyjniki", slug: "naszyjniki", name: "Naszyjniki", description: "Łańcuszki i zawieszki do noszenia warstwami.", productCount: 0, image: placeholderImage("Naszyjniki", 30, "necklace", 800, 1000) },
  { id: "l-kolczyki", slug: "kolczyki", name: "Kolczyki", description: "Sztyfty, koła i wiszące kolczyki.", productCount: 0, image: placeholderImage("Kolczyki", 20, "earrings", 800, 1000) },
  { id: "l-zegarki", slug: "zegarki", name: "Zegarki", description: "Zegarki z kopertą ze stali i szafirowym szkłem.", productCount: 0, image: placeholderImage("Zegarki", 210, "watch", 800, 1000) },
];

const kamien = (v: string, l: string): [string, string, string, string] => ["kamien", "Kamień", v, l];
const kolekcja = (v: string, l: string): [string, string, string, string] => ["kolekcja", "Kolekcja", v, l];

const specs: FixtureSpec[] = [
  { id: "l01", name: "Pierścionek Kropla z topazem", category: "l-pierscionki", price: 390, priceFor: metalPrice(390), options: [METAL, RING], shape: "ring", hue: 200, badges: ["bestseller"], rating: [4.9, 87], summary: "Pierścionek z topazem London Blue w oprawie koszyczkowej.", specs: [["Kamień", "topaz London Blue, 6 × 4 mm"], ["Próba", "925 lub 585"], ["Grawer", "bezpłatny, do 15 znaków"]], related: ["l03", "l05"], attributes: [kamien("topaz", "Topaz"), kolekcja("kropla", "Kropla")], leadTimeDays: 7 },
  { id: "l02", name: "Obrączka Linia", category: "l-pierscionki", price: 290, priceFor: metalPrice(290), options: [METAL, RING], shape: "ring", hue: 45, rating: [4.8, 140], summary: "Gładka obrączka o płaskim profilu, szerokość 3 mm.", specs: [["Szerokość", "3 mm"], ["Grawer", "bezpłatny"]], related: ["l01"], attributes: [kamien("brak", "Bez kamienia"), kolekcja("linia", "Linia")], leadTimeDays: 10 },
  { id: "l03", name: "Naszyjnik Kropla z topazem", category: "l-naszyjniki", price: 340, priceFor: metalPrice(340), options: [METAL, LENGTH], shape: "necklace", hue: 205, badges: ["new"], rating: [4.7, 31], summary: "Zawieszka z topazem na delikatnym łańcuszku ankier.", specs: [["Kamień", "topaz London Blue"], ["Łańcuszek", "ankier 1,2 mm"]], related: ["l01", "l06"], attributes: [kamien("topaz", "Topaz"), kolekcja("kropla", "Kropla")] },
  { id: "l04", name: "Łańcuszek Splot", category: "l-naszyjniki", price: 220, priceFor: metalPrice(220), options: [METAL, LENGTH], shape: "necklace", hue: 40, badges: ["bestseller"], rating: [4.8, 203], summary: "Łańcuszek splot singapurski — idealny do noszenia warstwami.", specs: [["Grubość", "1,5 mm"]], related: ["l03"], attributes: [kamien("brak", "Bez kamienia"), kolekcja("linia", "Linia")] },
  { id: "l05", name: "Kolczyki Kropla z topazem", category: "l-kolczyki", price: 360, priceFor: metalPrice(360), compareAt: 420, lowest30d: 390, options: [METAL], shape: "earrings", hue: 200, badges: ["sale"], rating: [4.6, 26], summary: "Sztyfty z topazem w oprawie koszyczkowej.", specs: [["Zapięcie", "motylek"]], related: ["l01", "l03"], attributes: [kamien("topaz", "Topaz"), kolekcja("kropla", "Kropla")] },
  { id: "l06", name: "Koła Księżyc", category: "l-kolczyki", price: 260, priceFor: metalPrice(260), options: [METAL], shape: "earrings", hue: 50, badges: ["new"], rating: [4.7, 19], summary: "Lekkie koła o średnicy 20 mm.", specs: [["Średnica", "20 mm"]], related: ["l04"], attributes: [kamien("brak", "Bez kamienia"), kolekcja("ksiezyc", "Księżyc")] },
  { id: "l07", name: "Kolczyki Perła Bałtyk", category: "l-kolczyki", price: 310, priceFor: metalPrice(310), options: [METAL], shape: "earrings", hue: 30, rating: [4.9, 44], summary: "Perły słodkowodne na krótkich sztyftach.", specs: [["Perła", "słodkowodna, 7–7,5 mm"]], related: ["l06"], attributes: [kamien("perla", "Perła"), kolekcja("ksiezyc", "Księżyc")] },
  { id: "l08", name: "Zegarek Południk 36 mm", category: "l-zegarki", price: 1290, options: [{ code: "pasek", label: "Pasek", display: "swatch", values: [{ value: "skora-brazowa", label: "Skóra brązowa", swatch: "#7a4b2a" }, { value: "bransoleta", label: "Bransoleta stalowa", swatch: "#b9bcc0" }] }], priceFor: (o) => (o["pasek"] === "bransoleta" ? 1490 : 1290), shape: "watch", hue: 215, badges: ["bestseller"], rating: [4.8, 58], summary: "Klasyczny zegarek z mechanizmem automatycznym i szkłem szafirowym.", specs: [["Koperta", "stal 316L, 36 mm"], ["Mechanizm", "automatyczny"], ["Wodoszczelność", "5 ATM"], ["Gwarancja", "24 miesiące"]], related: ["l09"], attributes: [kamien("brak", "Bez kamienia"), kolekcja("poludnik", "Południk")] },
  { id: "l09", name: "Zegarek Południk 40 mm", category: "l-zegarki", price: 1390, options: [], shape: "watch", hue: 220, badges: ["new"], rating: [4.6, 12], summary: "Większa koperta, czarna tarcza, pasek skórzany.", specs: [["Koperta", "stal 316L, 40 mm"], ["Mechanizm", "automatyczny"]], related: ["l08"], attributes: [kamien("brak", "Bez kamienia"), kolekcja("poludnik", "Południk")] },
];

export const products = specs.map((s) => buildFixtureProduct({ ...s, extraShapes: ["scene", s.shape] }, "PLN"));
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "o-nas", title: "O pracowni", body: "Fikcyjna pracownia złotnicza używana w danych testowych fabryki. Treść zastępcza." },
  { slug: "dostawa-i-zwroty", title: "Dostawa i zwroty", body: "Wysyłka ubezpieczona, w pudełku prezentowym. 30 dni na zwrot (bez biżuterii z grawerem). Treść zastępcza." },
  { slug: "kontakt", title: "Kontakt", body: "ul. Przykładowa 1, 00-000 Miasto. Treść zastępcza." },
];

export const posts: Post[] = [
  { slug: "jak-zmierzyc-palec", title: "Jak zmierzyć rozmiar pierścionka", excerpt: "Pasek papieru, linijka i dwie minuty.", publishedAt: "2026-11-02", image: placeholderImage("Rozmiar pierścionka", 40, "ring", 800, 560) },
  { slug: "srebro-czy-zloto", title: "Srebro czy złoto na co dzień", excerpt: "Twardość, pielęgnacja i alergie — porównanie.", publishedAt: "2026-10-01", image: placeholderImage("Srebro i złoto", 45, "necklace", 800, 560) },
  { slug: "pielegnacja-perel", title: "Pielęgnacja pereł", excerpt: "Perfumy na końcu, perły na samym końcu.", publishedAt: "2026-09-05", image: placeholderImage("Perły", 30, "earrings", 800, 560) },
];
