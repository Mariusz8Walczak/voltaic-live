import type { Category, ContentPage, Post, ProductOption } from "../types.js";
import { EN_VIEW_LABEL, buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/**
 * Synthetic US electronics catalogue (family `circuit`, showcase shop "Voltaic Supply", PRD-012): audio and remote-work
 * gear for people who read spec sheets. English, USD, fictional brands (Arcwave, Ohmline, Lumora, Kestrel). Deterministic.
 */

const COLOR = (...vals: [string, string, string][]): ProductOption => ({
  code: "color",
  label: "Color",
  display: "swatch",
  values: vals.map(([value, label, swatch]) => ({ value, label, swatch })),
});
const graphite: [string, string, string] = ["graphite", "Graphite", "#3a3d42"];
const silver: [string, string, string] = ["silver", "Silver", "#d5d8dc"];
const sand: [string, string, string] = ["sand", "Sand", "#d8cbb4"];
const LENGTH = (...ft: number[]): ProductOption => ({
  code: "length",
  label: "Length",
  display: "button",
  values: ft.map((f) => ({ value: `${f}ft`, label: `${f} ft` })),
});

export const categories: Category[] = [
  { id: "e-headphones", slug: "headphones", name: "Headphones", description: "Over-ear and in-ear, with ANC, codec and battery life on every card.", productCount: 0, image: placeholderImage("Headphones", 260, "headphones", 800, 800) },
  { id: "e-speakers", slug: "speakers", name: "Speakers", description: "Desk and portable speakers.", productCount: 0, image: placeholderImage("Speakers", 250, "box", 800, 800) },
  { id: "e-chargers", slug: "chargers", name: "Chargers & cables", description: "USB-C Power Delivery chargers and certified cables.", productCount: 0, image: placeholderImage("Chargers", 200, "box", 800, 800) },
  { id: "e-hubs", slug: "hubs-docks", name: "Hubs & docks", description: "One cable to your laptop: displays, Ethernet and power.", productCount: 0, image: placeholderImage("Hubs and docks", 215, "laptop", 800, 800) },
  { id: "e-monitors", slug: "monitors", name: "Monitors", description: "Matte, color-accurate displays for long workdays.", productCount: 0, image: placeholderImage("Monitors", 220, "laptop", 800, 800) },
  { id: "e-webcams", slug: "webcams", name: "Webcams", description: "Sharp video calls in any light.", productCount: 0, image: placeholderImage("Webcams", 190, "phone", 800, 800) },
];

const brand = (v: string, l: string): [string, string, string, string] => ["brand", "Brand", v, l];
const anc = (on: boolean): [string, string, string, string] => ["anc", "Noise cancelling", on ? "yes" : "no", on ? "Active (ANC)" : "None"];
const power = (w: number): [string, string, string, string] => ["power", "Charging power", `${w}w`, `${w} W`];

const specs: FixtureSpec[] = [
  { id: "e01", name: "Arcwave Quiet 700 ANC Headphones", category: "e-headphones", price: 249, compareAt: 299, lowest30d: 279, options: [COLOR(graphite, sand)], shape: "headphones", hue: 260, badges: ["sale", "bestseller"], rating: [4.7, 812], summary: "Over-ear, adaptive ANC, 40-hour battery, multipoint Bluetooth 5.3.", specs: [["Type", "Over-ear, closed back"], ["Noise cancelling", "Adaptive ANC, 6 mics"], ["Battery", "Up to 40 h (ANC on)"], ["Codecs", "SBC, AAC, LDAC"], ["Charging", "USB-C, 10 min = 5 h"], ["Charger in box", "No (USB-C cable included)"], ["Warranty", "2 years"]], related: ["e02", "e05"], attributes: [brand("arcwave", "Arcwave"), anc(true)] },
  { id: "e02", name: "Arcwave Buds Pro", category: "e-headphones", price: 179, options: [COLOR(graphite, silver)], shape: "headphones", hue: 270, badges: ["new"], rating: [4.5, 264], summary: "True wireless earbuds with ANC and a wireless charging case.", specs: [["Type", "In-ear, true wireless"], ["Noise cancelling", "Hybrid ANC"], ["Battery", "7 h + 21 h with case"], ["Codecs", "SBC, AAC"], ["Water resistance", "IPX4"], ["Charger in box", "No"]], related: ["e01", "e05"], attributes: [brand("arcwave", "Arcwave"), anc(true)] },
  { id: "e03", name: "Arcwave Studio Wired Headphones", category: "e-headphones", price: 129, options: [], shape: "headphones", hue: 250, rating: [4.6, 98], summary: "Open-back reference headphones for mixing and long listening sessions.", specs: [["Type", "Over-ear, open back"], ["Impedance", "32 Ω"], ["Cable", "Detachable, 3.5 mm + 6.35 mm adapter"]], related: ["e01"], attributes: [brand("arcwave", "Arcwave"), anc(false)] },
  { id: "e04", name: "Arcwave Desk Speaker Pair", category: "e-speakers", price: 199, options: [COLOR(graphite, sand)], shape: "box", hue: 245, badges: ["bestseller"], rating: [4.6, 177], summary: "Powered bookshelf speakers with USB-C audio input for your desk.", specs: [["Output", "2 × 30 W"], ["Inputs", "USB-C audio, Bluetooth 5.3, 3.5 mm"], ["Size", "6.5 × 4.3 × 5.1 in each"]], related: ["e05"], attributes: [brand("arcwave", "Arcwave"), anc(false)] },
  { id: "e05", name: "Arcwave Go Portable Speaker", category: "e-speakers", price: 89, options: [COLOR(graphite, sand)], shape: "box", hue: 255, rating: [4.4, 340], summary: "Waterproof speaker with a 16-hour battery and USB-C charging.", specs: [["Output", "12 W"], ["Battery", "Up to 16 h"], ["Water resistance", "IP67"]], related: ["e04"], attributes: [brand("arcwave", "Arcwave"), anc(false)] },
  { id: "e06", name: "Ohmline 65W USB-C GaN Charger", category: "e-chargers", price: 49, options: [COLOR(graphite, silver)], shape: "box", hue: 200, badges: ["bestseller"], rating: [4.8, 1203], summary: "Two USB-C ports, USB Power Delivery 3.0 and PPS. Charges a laptop and a phone at once.", specs: [["Max output", "65 W (single port)"], ["Ports", "2 × USB-C"], ["Standard", "USB PD 3.0, PPS"], ["Plug", "US, foldable"], ["Certification", "UL listed"]], related: ["e07", "e08"], attributes: [brand("ohmline", "Ohmline"), power(65)] },
  { id: "e07", name: "Ohmline 100W USB-C Charger", category: "e-chargers", price: 69, options: [], shape: "box", hue: 205, badges: ["new"], rating: [4.7, 211], summary: "Enough power for a 16-inch laptop, plus two more ports for everything else.", specs: [["Max output", "100 W"], ["Ports", "3 × USB-C, 1 × USB-A"], ["Standard", "USB PD 3.0"]], related: ["e06", "e08"], attributes: [brand("ohmline", "Ohmline"), power(100)] },
  { id: "e08", name: "Ohmline USB-C to USB-C Cable 240W", category: "e-chargers", price: 19, priceFor: (o) => (o["length"] === "6ft" ? 24 : 19), options: [LENGTH(3, 6)], shape: "box", hue: 195, rating: [4.8, 655], summary: "Braided USB-C cable rated for 240 W charging and USB 2.0 data.", specs: [["Power", "Up to 240 W (USB PD 3.1 EPR)"], ["Data", "USB 2.0, 480 Mb/s"], ["Jacket", "Braided nylon"]], related: ["e06", "e07"], attributes: [brand("ohmline", "Ohmline"), power(240)] },
  { id: "e09", name: "Ohmline 8-in-1 USB-C Hub", category: "e-hubs", price: 79, options: [], shape: "laptop", hue: 215, rating: [4.5, 389], summary: "4K HDMI, Gigabit Ethernet, SD card and 100 W pass-through charging.", specs: [["Ports", "HDMI 4K60, 2 × USB-A, USB-C data, Ethernet, SD, microSD, USB-C PD in"], ["Pass-through", "Up to 100 W"]], related: ["e06", "e10"], attributes: [brand("ohmline", "Ohmline"), power(100)] },
  { id: "e10", name: "Ohmline Thunderbolt 4 Dock", category: "e-hubs", price: 229, outOfStock: [""], options: [], shape: "laptop", hue: 225, rating: [4.6, 74], summary: "Two 4K displays, 96 W laptop charging and 11 ports from one cable.", specs: [["Displays", "2 × 4K60 or 1 × 8K30"], ["Laptop charging", "96 W"], ["Ports", "11"]], related: ["e09", "e11"], attributes: [brand("ohmline", "Ohmline"), power(96)] },
  { id: "e11", name: "Lumora 27\" 4K USB-C Monitor", category: "e-monitors", price: 449, compareAt: 499, lowest30d: 479, options: [], shape: "laptop", hue: 220, badges: ["sale"], rating: [4.7, 152], summary: "Matte 27-inch 4K IPS panel with 90 W USB-C. One cable for display, data and power.", specs: [["Panel", "27\" IPS, 3840 × 2160, matte"], ["Color", "99% sRGB, factory calibrated"], ["USB-C", "DisplayPort Alt Mode, 90 W charging"], ["Stand", "Height, tilt, swivel, pivot"]], related: ["e10", "e12"], attributes: [brand("lumora", "Lumora"), power(90)] },
  { id: "e12", name: "Kestrel 4K Webcam", category: "e-webcams", price: 139, options: [], shape: "phone", hue: 190, badges: ["new"], rating: [4.4, 88], summary: "4K sensor, auto light correction and a privacy shutter.", specs: [["Resolution", "4K30 / 1080p60"], ["Field of view", "65°–90°, adjustable"], ["Microphones", "Dual, noise reducing"], ["Mount", "Monitor clip + tripod thread"]], related: ["e11"], attributes: [brand("kestrel", "Kestrel"), power(0)] },
];

export const products = specs.map((s) => buildFixtureProduct({ ...s, extraShapes: ["scene", s.shape] }, "USD", EN_VIEW_LABEL));
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "about", title: "About us", body: "A fictional electronics store used as factory test data. Placeholder text." },
  { slug: "shipping-returns", title: "Shipping & returns", body: "Orders placed by 2 p.m. ship the same business day. Free shipping on orders over $50. 30-day returns. Placeholder text." },
  { slug: "contact", title: "Contact", body: "123 Example Street, Springfield, USA. Placeholder text." },
  { slug: "terms", title: "Terms of service", body: "Placeholder terms for a fictional store." },
  { slug: "privacy", title: "Privacy policy", body: "Placeholder privacy policy for a fictional store." },
];

export const posts: Post[] = [
  { slug: "usb-c-charger-guide", title: "How many watts does your charger need?", excerpt: "USB Power Delivery, PPS and why a bigger charger is not always faster.", publishedAt: "2026-11-10", image: placeholderImage("Charger", 200, "box", 800, 560) },
  { slug: "how-anc-works", title: "How active noise cancelling works", excerpt: "Microphones, inverted sound waves and why voices still get through.", publishedAt: "2026-10-15", image: placeholderImage("Headphones", 260, "headphones", 800, 560) },
  { slug: "one-cable-desk", title: "The one-cable desk", excerpt: "Monitor, dock and charger: what to check before you buy.", publishedAt: "2026-09-12", image: placeholderImage("Desk setup", 220, "laptop", 800, 560) },
];
