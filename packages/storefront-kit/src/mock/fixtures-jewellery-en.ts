import type { Category, ContentPage, Post, ProductOption } from "../types.js";
import { EN_VIEW_LABEL, buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/**
 * Synthetic US jewelry catalogue (family `lumen`, showcase shop "Maison Aurel", PRD-012): fine jewelry and watches,
 * editorial tone. English, USD, fictional atelier. Metal fineness and stone origin are disclosed in the specs (FTC Jewelry Guides).
 */

const METAL: ProductOption = {
  code: "metal",
  label: "Metal",
  display: "swatch",
  values: [
    { value: "14k-yellow", label: "14K yellow gold", swatch: "#d4a64a" },
    { value: "14k-white", label: "14K white gold", swatch: "#d9dadc" },
    { value: "18k-yellow", label: "18K yellow gold", swatch: "#c9962c" },
  ],
};
const RING: ProductOption = {
  code: "ring-size",
  label: "Ring size (US)",
  display: "select",
  values: ["5", "5.5", "6", "6.5", "7", "7.5", "8", "8.5", "9"].map((v) => ({ value: v, label: v })),
};
const LENGTH: ProductOption = {
  code: "chain-length",
  label: "Chain length",
  display: "button",
  values: [16, 18, 20].map((v) => ({ value: `${v}in`, label: `${v} in` })),
};

/** 18K costs ~1.3x 14K in this fictional price list. */
const metalPrice = (k14: number) => (o: Record<string, string>) => (o["metal"] === "18k-yellow" ? Math.round((k14 * 1.3) / 10) * 10 : k14);

export const categories: Category[] = [
  { id: "l-rings", slug: "rings", name: "Rings", description: "Engagement rings, wedding bands and everyday rings.", productCount: 0, image: placeholderImage("Rings", 40, "ring", 800, 1000) },
  { id: "l-necklaces", slug: "necklaces", name: "Necklaces", description: "Pendants and fine chains made for layering.", productCount: 0, image: placeholderImage("Necklaces", 30, "necklace", 800, 1000) },
  { id: "l-earrings", slug: "earrings", name: "Earrings", description: "Studs, hoops and drops.", productCount: 0, image: placeholderImage("Earrings", 20, "earrings", 800, 1000) },
  { id: "l-watches", slug: "watches", name: "Watches", description: "Automatic watches with sapphire crystal.", productCount: 0, image: placeholderImage("Watches", 210, "watch", 800, 1000) },
];

const stone = (v: string, l: string): [string, string, string, string] => ["stone", "Stone", v, l];
const collection = (v: string, l: string): [string, string, string, string] => ["collection", "Collection", v, l];

const specs: FixtureSpec[] = [
  { id: "l01", name: "Solène Solitaire Ring, Lab-Grown Diamond", category: "l-rings", price: 1890, priceFor: metalPrice(1890), options: [METAL, RING], shape: "ring", hue: 45, badges: ["bestseller"], rating: [4.9, 214], summary: "A 1 ct lab-grown diamond in a six-prong cathedral setting.", specs: [["Stone", "Lab-grown diamond, 1.00 ct, round brilliant"], ["Grade", "F color, VS1 clarity, IGI certified"], ["Treatment", "None"], ["Metal", "14K or 18K gold, stamped"], ["Engraving", "Free, up to 15 characters"]], related: ["l02", "l05"], attributes: [stone("lab-grown-diamond", "Lab-grown diamond"), collection("solene", "Solène")], leadTimeDays: 10 },
  { id: "l02", name: "Solène Wedding Band", category: "l-rings", price: 690, priceFor: metalPrice(690), options: [METAL, RING], shape: "ring", hue: 42, rating: [4.8, 168], summary: "A 2.5 mm comfort-fit band that sits flush with the Solène solitaire.", specs: [["Width", "2.5 mm, comfort fit"], ["Metal", "14K or 18K gold, stamped"], ["Engraving", "Free"]], related: ["l01"], attributes: [stone("none", "No stone"), collection("solene", "Solène")], leadTimeDays: 7 },
  { id: "l03", name: "Aurel Sapphire Ring", category: "l-rings", price: 1290, priceFor: metalPrice(1290), options: [METAL, RING], shape: "ring", hue: 225, badges: ["new"], rating: [4.7, 41], summary: "An oval blue sapphire with two tapered side stones.", specs: [["Stone", "Natural sapphire, 1.2 ct, oval"], ["Treatment", "Heated (standard for sapphire, disclosed)"], ["Side stones", "Natural diamonds, 0.10 ct total"]], related: ["l01", "l06"], attributes: [stone("natural-sapphire", "Natural sapphire"), collection("aurel", "Aurel")], leadTimeDays: 10 },
  { id: "l04", name: "Fine Paperclip Chain", category: "l-necklaces", price: 420, priceFor: metalPrice(420), options: [METAL, LENGTH], shape: "necklace", hue: 40, badges: ["bestseller"], rating: [4.8, 390], summary: "A light paperclip chain, made to layer.", specs: [["Width", "2.2 mm"], ["Clasp", "Lobster"], ["Metal", "Solid 14K or 18K gold"]], related: ["l05"], attributes: [stone("none", "No stone"), collection("everyday", "Everyday")] },
  { id: "l05", name: "Solène Diamond Pendant", category: "l-necklaces", price: 790, priceFor: metalPrice(790), options: [METAL, LENGTH], shape: "necklace", hue: 48, badges: ["new"], rating: [4.7, 77], summary: "A 0.25 ct natural diamond on a fine cable chain.", specs: [["Stone", "Natural diamond, 0.25 ct, G color, SI1"], ["Treatment", "None"], ["Chain", "Cable, 1.1 mm"]], related: ["l01", "l07"], attributes: [stone("natural-diamond", "Natural diamond"), collection("solene", "Solène")] },
  { id: "l06", name: "Crescent Hoops", category: "l-earrings", price: 360, priceFor: metalPrice(360), compareAt: 420, options: [METAL], shape: "earrings", hue: 50, badges: ["sale"], rating: [4.6, 58], summary: "Light 20 mm hoops with a hinged click closure.", specs: [["Diameter", "20 mm"], ["Closure", "Hinged click"]], related: ["l04"], attributes: [stone("none", "No stone"), collection("everyday", "Everyday")] },
  { id: "l07", name: "Pearl Studs", category: "l-earrings", price: 290, priceFor: metalPrice(290), options: [METAL], shape: "earrings", hue: 30, rating: [4.9, 96], summary: "Cultured freshwater pearls on gold posts.", specs: [["Pearl", "Cultured freshwater, 7–7.5 mm"], ["Treatment", "None"]], related: ["l05"], attributes: [stone("cultured-pearl", "Cultured pearl"), collection("everyday", "Everyday")] },
  { id: "l08", name: "Méridien Automatic 36 mm", category: "l-watches", price: 1450, options: [{ code: "strap", label: "Strap", display: "swatch", values: [{ value: "brown-leather", label: "Brown leather", swatch: "#7a4b2a" }, { value: "steel-bracelet", label: "Steel bracelet", swatch: "#b9bcc0" }] }], priceFor: (o) => (o["strap"] === "steel-bracelet" ? 1650 : 1450), shape: "watch", hue: 215, badges: ["bestseller"], rating: [4.8, 63], summary: "A classic automatic with sapphire crystal and a 42-hour power reserve.", specs: [["Case", "316L steel, 36 mm"], ["Movement", "Automatic, 42 h power reserve"], ["Water resistance", "50 m"], ["Warranty", "2 years"]], related: ["l09"], attributes: [stone("none", "No stone"), collection("meridien", "Méridien")] },
  { id: "l09", name: "Méridien Automatic 40 mm", category: "l-watches", price: 1550, options: [], shape: "watch", hue: 220, badges: ["new"], rating: [4.6, 18], summary: "The larger case with a black dial and leather strap.", specs: [["Case", "316L steel, 40 mm"], ["Movement", "Automatic"]], related: ["l08"], attributes: [stone("none", "No stone"), collection("meridien", "Méridien")] },
];

export const products = specs.map((s) => buildFixtureProduct({ ...s, extraShapes: ["scene", s.shape] }, "USD", EN_VIEW_LABEL));
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "about", title: "The atelier", body: "A fictional jewelry atelier used as factory test data. Placeholder text." },
  { slug: "shipping-returns", title: "Shipping & returns", body: "Free insured shipping in a gift box. 30-day returns on non-engraved pieces. Placeholder text." },
  { slug: "contact", title: "Contact", body: "123 Example Street, Springfield, USA. Placeholder text." },
  { slug: "terms", title: "Terms of service", body: "Placeholder terms for a fictional store." },
  { slug: "privacy", title: "Privacy policy", body: "Placeholder privacy policy for a fictional store." },
];

export const posts: Post[] = [
  { slug: "find-her-ring-size", title: "How to find her ring size, secretly", excerpt: "A borrowed ring, a printable sizer and our free resizing.", publishedAt: "2026-11-02", image: placeholderImage("Ring size", 40, "ring", 800, 560) },
  { slug: "natural-vs-lab-grown", title: "Natural or lab-grown diamond?", excerpt: "Same stone, different origin: what changes and what doesn't.", publishedAt: "2026-10-01", image: placeholderImage("Diamonds", 45, "ring", 800, 560) },
  { slug: "caring-for-pearls", title: "Caring for pearls", excerpt: "Perfume first, pearls last.", publishedAt: "2026-09-05", image: placeholderImage("Pearls", 30, "earrings", 800, 560) },
];
