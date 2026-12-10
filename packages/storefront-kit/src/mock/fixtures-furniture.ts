import type { Category, ContentPage, Post, Product, ProductBadge, ProductOption, Variant } from "../types.js";
import { placeholderImage } from "./placeholder.js";

/**
 * Synthetic furniture catalog for the mock client. Fictional shop, fictional products.
 * Deterministic: no dates from the clock, no randomness.
 */

const CUR = "PLN";

type Shape = Parameters<typeof placeholderImage>[2];

const WOODS: ProductOption = {
  code: "drewno",
  label: "Drewno",
  display: "swatch",
  values: [
    { value: "dab", label: "Dąb naturalny", swatch: "#c8a274" },
    { value: "orzech", label: "Orzech", swatch: "#6b4a33" },
    { value: "jesion", label: "Jesion bielony", swatch: "#e6dccb" },
  ],
};

const FABRICS: ProductOption = {
  code: "tkanina",
  label: "Tkanina",
  display: "swatch",
  values: [
    { value: "len", label: "Len piaskowy", swatch: "#d9cdb4" },
    { value: "boucle", label: "Bouclé kremowe", swatch: "#f1ece2" },
    { value: "welur", label: "Welur butelkowa zieleń", swatch: "#2f4a3c" },
  ],
};

function sizes(values: string[]): ProductOption {
  return {
    code: "wymiar",
    label: "Wymiar",
    display: "button",
    values: values.map((v) => ({ value: v, label: v })),
  };
}

export const categories: Category[] = [
  { id: "c-stoly", slug: "stoly", name: "Stoły", description: "Stoły z litego drewna, robione na wymiar.", productCount: 0, image: placeholderImage("Stoły", 30, "table", 800, 800) },
  { id: "c-krzesla", slug: "krzesla", name: "Krzesła", description: "Krzesła i hokery do jadalni i kuchni.", productCount: 0, image: placeholderImage("Krzesła", 20, "chair", 800, 800) },
  { id: "c-sofy", slug: "sofy", name: "Sofy i fotele", description: "Miękkie siedziska w naturalnych tkaninach.", productCount: 0, image: placeholderImage("Sofy i fotele", 90, "sofa", 800, 800) },
  { id: "c-oswietlenie", slug: "oswietlenie", name: "Oświetlenie", description: "Lampy stojące, wiszące i stołowe.", productCount: 0, image: placeholderImage("Oświetlenie", 45, "lamp", 800, 800) },
  { id: "c-przechowywanie", slug: "przechowywanie", name: "Przechowywanie", description: "Regały, komody i półki.", productCount: 0, image: placeholderImage("Przechowywanie", 15, "shelf", 800, 800) },
  { id: "c-dodatki", slug: "dodatki", name: "Dodatki", description: "Ceramika, tekstylia i drobiazgi.", productCount: 0, image: placeholderImage("Dodatki", 160, "vase", 800, 800) },
];

interface Spec {
  id: string;
  name: string;
  category: string;
  price: number; // PLN, gross
  compareAt?: number;
  lowest30d?: number;
  shape: Shape;
  hue: number;
  options: ProductOption[];
  badges?: ProductBadge[];
  leadTimeDays?: number;
  outOfStock?: string[]; // variant keys
  rating?: [number, number];
  summary: string;
  specs: [string, string][];
  related?: string[];
}

const specs: Spec[] = [
  { id: "p01", name: "Stół Kora rozkładany", category: "c-stoly", price: 4890, shape: "table", hue: 32, options: [WOODS, sizes(["160 cm", "200 cm", "240 cm"])], badges: ["bestseller", "made-to-order"], leadTimeDays: 21, rating: [4.8, 37], summary: "Rozkładany stół z litego drewna z prostymi, zbieżnymi nogami.", specs: [["Materiał", "lite drewno, olej-wosk"], ["Wysokość", "76 cm"], ["Głębokość", "90 cm"], ["Rozkładanie", "+50 cm, wkładka w komplecie"]], related: ["p03", "p04", "p07"] },
  { id: "p02", name: "Stół Pień okrągły", category: "c-stoly", price: 3690, compareAt: 4190, lowest30d: 3990, shape: "table", hue: 28, options: [WOODS, sizes(["Ø 110 cm", "Ø 130 cm"])], badges: ["sale"], leadTimeDays: 14, rating: [4.6, 18], summary: "Okrągły stół na centralnej, toczonej nodze.", specs: [["Materiał", "lite drewno"], ["Wysokość", "75 cm"]], related: ["p03", "p05"] },
  { id: "p03", name: "Krzesło Wiór", category: "c-krzesla", price: 890, shape: "chair", hue: 24, options: [WOODS], badges: ["bestseller"], rating: [4.7, 52], summary: "Lekkie krzesło z giętym oparciem i siedziskiem z forniru.", specs: [["Wysokość siedziska", "46 cm"], ["Waga", "4,2 kg"]], related: ["p01", "p04"] },
  { id: "p04", name: "Krzesło Ława tapicerowane", category: "c-krzesla", price: 1190, shape: "chair", hue: 70, options: [WOODS, FABRICS], badges: ["new"], rating: [4.5, 9], summary: "Krzesło z miękkim siedziskiem w tkaninie odpornej na plamy.", specs: [["Wysokość siedziska", "47 cm"], ["Tkanina", "40 000 cykli Martindale"]], related: ["p01", "p03"] },
  { id: "p05", name: "Hoker Słupek", category: "c-krzesla", price: 640, compareAt: 790, lowest30d: 690, shape: "chair", hue: 18, options: [WOODS, sizes(["65 cm", "75 cm"])], badges: ["sale"], outOfStock: ["orzech|75 cm"], rating: [4.4, 21], summary: "Hoker barowy z podnóżkiem z mosiądzu.", specs: [["Wysokość", "65 lub 75 cm"]], related: ["p02"] },
  { id: "p06", name: "Sofa Wydma 3-os.", category: "c-sofy", price: 6490, shape: "sofa", hue: 40, options: [FABRICS], badges: ["made-to-order"], leadTimeDays: 35, rating: [4.9, 14], summary: "Głęboka sofa z wyjmowanymi poduchami i zdejmowanym pokrowcem.", specs: [["Szerokość", "228 cm"], ["Głębokość siedziska", "62 cm"], ["Pokrowiec", "zdejmowany, pranie 30°C"]], related: ["p07", "p10"] },
  { id: "p07", name: "Fotel Kokon", category: "c-sofy", price: 2790, shape: "sofa", hue: 100, options: [FABRICS], badges: ["new"], rating: [4.6, 11], summary: "Zaokrąglony fotel, który obejmuje jak kokon.", specs: [["Szerokość", "84 cm"]], related: ["p06", "p09"] },
  { id: "p08", name: "Puf Kamień", category: "c-sofy", price: 590, shape: "vase", hue: 35, options: [FABRICS], rating: [4.3, 8], summary: "Okrągły puf, który służy też jako stolik.", specs: [["Średnica", "50 cm"]], related: ["p06"] },
  { id: "p09", name: "Lampa stojąca Trzcina", category: "c-oswietlenie", price: 1290, shape: "lamp", hue: 42, options: [WOODS], badges: ["bestseller"], rating: [4.8, 26], summary: "Smukła lampa z abażurem z lnu.", specs: [["Wysokość", "158 cm"], ["Źródło światła", "E27, max 40 W"]], related: ["p07", "p10"] },
  { id: "p10", name: "Lampa wisząca Dzwon", category: "c-oswietlenie", price: 790, compareAt: 920, lowest30d: 850, shape: "lamp", hue: 50, options: [sizes(["Ø 30 cm", "Ø 45 cm"])], badges: ["sale"], rating: [4.5, 30], summary: "Ceramiczny klosz szkliwiony ręcznie.", specs: [["Kabel", "150 cm, tekstylny"]], related: ["p09"] },
  { id: "p11", name: "Regał Drabina", category: "c-przechowywanie", price: 1590, shape: "shelf", hue: 26, options: [WOODS], rating: [4.4, 12], summary: "Opierany o ścianę regał z pięcioma półkami.", specs: [["Wysokość", "190 cm"]], related: ["p12"] },
  { id: "p12", name: "Komoda Słoje", category: "c-przechowywanie", price: 3290, shape: "shelf", hue: 22, options: [WOODS, sizes(["120 cm", "160 cm"])], badges: ["made-to-order"], leadTimeDays: 28, rating: [4.7, 7], summary: "Komoda z frontami ryflowanymi na całej wysokości.", specs: [["Głębokość", "45 cm"], ["Szuflady", "pełny wysuw, cichy domyk"]], related: ["p11"] },
  { id: "p13", name: "Wazon Glina", category: "c-dodatki", price: 189, shape: "vase", hue: 18, options: [], badges: ["new"], rating: [4.9, 40], summary: "Toczony ręcznie wazon z niebarwionej gliny.", specs: [["Wysokość", "28 cm"]], related: ["p14"] },
  { id: "p14", name: "Pled Owczarnia", category: "c-dodatki", price: 349, shape: "vase", hue: 200, options: [], rating: [4.6, 19], summary: "Wełniany pled tkany w małej tkalni.", specs: [["Wymiar", "130 × 180 cm"], ["Skład", "100% wełna"]], related: ["p13", "p06"] },
  { id: "p15", name: "Stolik kawowy Kamyk", category: "c-stoly", price: 1490, shape: "table", hue: 36, options: [WOODS], badges: ["new"], rating: [4.5, 6], summary: "Niski stolik o miękkim, organicznym kształcie blatu.", specs: [["Wysokość", "38 cm"]], related: ["p06", "p08"] },
  { id: "p16", name: "Półka Listwa", category: "c-przechowywanie", price: 290, shape: "shelf", hue: 30, options: [WOODS, sizes(["60 cm", "90 cm"])], rating: [4.2, 15], summary: "Ścienna półka z ukrytym mocowaniem.", specs: [["Głębokość", "18 cm"]], related: ["p11"] },
];

function cartesian(options: ProductOption[]): Record<string, string>[] {
  return options.reduce<Record<string, string>[]>(
    (acc, opt) => acc.flatMap((combo) => opt.values.map((v) => ({ ...combo, [opt.code]: v.value }))),
    [{}],
  );
}

function buildProduct(s: Spec): Product {
  const combos = cartesian(s.options);
  const sizeOpt = s.options.find((o) => o.code === "wymiar");
  const variants: Variant[] = combos.map((opts, i) => {
    const sizeIdx = sizeOpt ? sizeOpt.values.findIndex((v) => v.value === opts["wymiar"]) : 0;
    const factor = 1 + Math.max(0, sizeIdx) * 0.15;
    const key = s.options.map((o) => opts[o.code]).join("|");
    const v: Variant = {
      id: `${s.id}-v${i + 1}`,
      sku: `${s.id.toUpperCase()}-${i + 1}`,
      options: opts,
      price: { amount: Math.round(s.price * factor) * 100, currency: CUR },
      inStock: !(s.outOfStock ?? []).includes(key),
    };
    if (s.compareAt) v.compareAtPrice = { amount: Math.round(s.compareAt * factor) * 100, currency: CUR };
    if (s.lowest30d) v.lowestPrice30d = { amount: Math.round(s.lowest30d * factor) * 100, currency: CUR };
    if (s.leadTimeDays) v.leadTimeDays = s.leadTimeDays;
    return v;
  });
  const slug = s.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const images = [0, 1, 2, 3].map((n) =>
    placeholderImage(n === 0 ? s.name : `${s.name} — ujęcie ${n + 1}`, (s.hue + n * 12) % 360, n === 1 ? "scene" : s.shape),
  );
  const product: Product = {
    id: s.id,
    slug,
    name: s.name,
    summary: s.summary,
    description: `${s.summary} Każdy egzemplarz powstaje w naszej pracowni i różni się rysunkiem słojów. Wykończenie olejowo-woskowe można odświeżać samodzielnie.`,
    categoryIds: [s.category],
    images,
    options: s.options,
    variants,
    badges: s.badges ?? [],
    specs: s.specs.map(([label, value]) => ({ label, value })),
    relatedIds: s.related ?? [],
  };
  if (s.rating) product.rating = { average: s.rating[0], count: s.rating[1] };
  return product;
}

export const products: Product[] = specs.map((s) => buildProduct(s));

for (const c of categories) {
  c.productCount = products.filter((p) => p.categoryIds.includes(c.id)).length;
}

export const pages: ContentPage[] = [
  { slug: "o-nas", title: "O pracowni", body: "Fikcyjna pracownia meblowa używana w danych testowych fabryki. Treść zastępcza." },
  { slug: "dostawa-i-zwroty", title: "Dostawa i zwroty", body: "Meble dostarczamy własnym transportem. Dodatki wysyłamy kurierem lub do paczkomatu. Treść zastępcza." },
  { slug: "kontakt", title: "Kontakt", body: "ul. Przykładowa 1, 00-000 Miasto. Treść zastępcza." },
];

export const posts: Post[] = [
  { slug: "jak-dbac-o-drewno", title: "Jak dbać o drewniany blat", excerpt: "Olej, wosk i kilka nawyków, dzięki którym stół posłuży pokoleniom.", publishedAt: "2026-10-02", image: placeholderImage("Pielęgnacja drewna", 30, "table", 800, 560) },
  { slug: "jadalnia-na-male-mieszkanie", title: "Jadalnia w małym mieszkaniu", excerpt: "Rozkładany stół i lekkie krzesła — jak zmieścić gości na 12 m².", publishedAt: "2026-09-14", image: placeholderImage("Mała jadalnia", 24, "chair", 800, 560) },
  { slug: "swiatlo-warstwami", title: "Światło warstwami", excerpt: "Lampa sufitowa to nie wszystko. Planujemy oświetlenie salonu.", publishedAt: "2026-08-27", image: placeholderImage("Oświetlenie salonu", 45, "lamp", 800, 560) },
];
