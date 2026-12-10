import type { Category, ContentPage, Post, ProductOption } from "../types.js";
import { buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/** Synthetic electronics catalogue (family `circuit`). Fictional brands. Deterministic. */

const STORAGE = (...gb: number[]): ProductOption => ({
  code: "pamiec",
  label: "Pamięć",
  display: "button",
  values: gb.map((g) => ({ value: `${g}gb`, label: g >= 1024 ? `${g / 1024} TB` : `${g} GB` })),
});
const COLOR = (...vals: [string, string, string][]): ProductOption => ({
  code: "kolor",
  label: "Kolor",
  display: "swatch",
  values: vals.map(([value, label, swatch]) => ({ value, label, swatch })),
});
const graphite: [string, string, string] = ["grafit", "Grafitowy", "#3a3d42"];
const silver: [string, string, string] = ["srebrny", "Srebrny", "#d5d8dc"];
const blue: [string, string, string] = ["niebieski", "Niebieski", "#3b5b8c"];

export const categories: Category[] = [
  { id: "e-smartfony", slug: "smartfony", name: "Smartfony", description: "Telefony z gwarancją producenta i ochroną ekranu w zestawie.", productCount: 0, image: placeholderImage("Smartfony", 215, "phone", 800, 800) },
  { id: "e-laptopy", slug: "laptopy", name: "Laptopy", description: "Ultrabooki i laptopy do pracy.", productCount: 0, image: placeholderImage("Laptopy", 220, "laptop", 800, 800) },
  { id: "e-audio", slug: "audio", name: "Audio", description: "Słuchawki i głośniki.", productCount: 0, image: placeholderImage("Audio", 260, "headphones", 800, 800) },
  { id: "e-smartwatche", slug: "smartwatche", name: "Smartwatche", description: "Zegarki sportowe i opaski.", productCount: 0, image: placeholderImage("Smartwatche", 190, "watch", 800, 800) },
];

const marka = (v: string, l: string): [string, string, string, string] => ["marka", "Marka", v, l];
const ekran = (v: string, l: string): [string, string, string, string] => ["ekran", "Przekątna ekranu", v, l];

const specs: FixtureSpec[] = [
  { id: "e01", name: "Smartfon Nova 8", category: "e-smartfony", price: 2199, priceFor: (o) => ({ "128gb": 2199, "256gb": 2499, "512gb": 2999 })[o["pamiec"]!] ?? 2199, options: [STORAGE(128, 256, 512), COLOR(graphite, silver, blue)], shape: "phone", hue: 215, badges: ["bestseller"], outOfStock: ["512gb|niebieski"], rating: [4.7, 412], summary: "6,1 cala OLED 120 Hz, aparat 50 Mpx, 5 lat aktualizacji.", specs: [["Ekran", "6,1\" OLED, 2400 × 1080, 120 Hz"], ["Procesor", "8 rdzeni, 3,2 GHz"], ["RAM", "8 GB"], ["Aparat", "50 Mpx + 12 Mpx szerokokątny"], ["Bateria", "4300 mAh, ładowanie 45 W"], ["Odporność", "IP68"], ["Gwarancja", "24 miesiące"]], related: ["e02", "e07"], attributes: [marka("nova", "Nova"), ekran("6-1", "6,1\"")] },
  { id: "e02", name: "Smartfon Nova 8 Pro", category: "e-smartfony", price: 3299, priceFor: (o) => ({ "256gb": 3299, "512gb": 3799 })[o["pamiec"]!] ?? 3299, options: [STORAGE(256, 512), COLOR(graphite, silver)], shape: "phone", hue: 225, badges: ["new"], rating: [4.8, 96], summary: "6,7 cala, teleobiektyw 5×, ramka tytanowa.", specs: [["Ekran", "6,7\" OLED LTPO, 1–120 Hz"], ["RAM", "12 GB"], ["Aparat", "50 Mpx + 48 Mpx + tele 5×"], ["Bateria", "5000 mAh"], ["Odporność", "IP68"]], related: ["e01"], attributes: [marka("nova", "Nova"), ekran("6-7", "6,7\"")] },
  { id: "e03", name: "Smartfon Pik A5", category: "e-smartfony", price: 999, compareAt: 1199, lowest30d: 1099, options: [STORAGE(128), COLOR(graphite, blue)], shape: "phone", hue: 200, badges: ["sale"], rating: [4.3, 188], summary: "Duża bateria i czysty Android w rozsądnej cenie.", specs: [["Ekran", "6,5\" LCD 90 Hz"], ["RAM", "6 GB"], ["Bateria", "5000 mAh"]], related: ["e01"], attributes: [marka("pik", "Pik"), ekran("6-5", "6,5\"")] },
  { id: "e04", name: "Laptop Lekki 14", category: "e-laptopy", price: 4299, priceFor: (o) => (o["pamiec"] === "1024gb" ? 4899 : 4299), options: [STORAGE(512, 1024), COLOR(silver, graphite)], shape: "laptop", hue: 220, badges: ["bestseller"], rating: [4.6, 74], summary: "1,2 kg, 18 godzin pracy na baterii, matowy ekran 2,8K.", specs: [["Ekran", "14\" 2880 × 1800, matowy"], ["Procesor", "12 rdzeni"], ["RAM", "16 GB LPDDR5X"], ["Waga", "1,2 kg"], ["Złącza", "2 × USB-C 4, USB-A, HDMI 2.1"]], related: ["e05", "e06"], attributes: [marka("lekki", "Lekki"), ekran("14", "14\"")] },
  { id: "e05", name: "Laptop Praca 16", category: "e-laptopy", price: 5499, options: [STORAGE(1024)], shape: "laptop", hue: 230, badges: ["new"], rating: [4.5, 21], summary: "Duży ekran, pełna klawiatura i 32 GB RAM do pracy z danymi.", specs: [["Ekran", "16\" 2560 × 1600, 165 Hz"], ["RAM", "32 GB"], ["Waga", "1,9 kg"]], related: ["e04"], attributes: [marka("lekki", "Lekki"), ekran("16", "16\"")] },
  { id: "e06", name: "Słuchawki Cisza ANC", category: "e-audio", price: 899, compareAt: 1099, lowest30d: 949, options: [COLOR(graphite, silver)], shape: "headphones", hue: 260, badges: ["sale", "bestseller"], rating: [4.7, 530], summary: "Nauszne, aktywna redukcja szumów, 40 godzin pracy.", specs: [["Typ", "nauszne, zamknięte"], ["ANC", "tak, adaptacyjne"], ["Bateria", "do 40 h"], ["Łączność", "Bluetooth 5.3, multipoint"]], related: ["e07"], attributes: [marka("cisza", "Cisza"), ekran("brak", "Bez ekranu")] },
  { id: "e07", name: "Słuchawki douszne Cisza Mini", category: "e-audio", price: 449, options: [COLOR(graphite, silver)], shape: "headphones", hue: 270, rating: [4.4, 211], summary: "Douszne TWS z ANC i etui ładowanym bezprzewodowo.", specs: [["Bateria", "6 h + 24 h z etui"], ["Odporność", "IPX4"]], related: ["e06", "e01"], attributes: [marka("cisza", "Cisza"), ekran("brak", "Bez ekranu")] },
  { id: "e08", name: "Smartwatch Tempo 2", category: "e-smartwatche", price: 1199, options: [COLOR(graphite, blue)], shape: "watch", hue: 190, badges: ["new"], rating: [4.5, 63], summary: "GPS dwuczęstotliwościowy, 14 dni na baterii, mapy offline.", specs: [["Ekran", "1,4\" AMOLED"], ["GPS", "L1 + L5"], ["Bateria", "do 14 dni"], ["Wodoszczelność", "5 ATM"]], related: ["e01"], attributes: [marka("tempo", "Tempo"), ekran("1-4", "1,4\"")] },
];

export const products = specs.map((s) => buildFixtureProduct({ ...s, extraShapes: ["scene", s.shape] }, "PLN"));
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "o-nas", title: "O sklepie", body: "Fikcyjny sklep z elektroniką używany w danych testowych fabryki. Treść zastępcza." },
  { slug: "dostawa-i-zwroty", title: "Dostawa i zwroty", body: "Wysyłka w 24 h, 30 dni na zwrot. Zużyty sprzęt odbieramy bezpłatnie przy dostawie nowego. Treść zastępcza." },
  { slug: "kontakt", title: "Kontakt", body: "ul. Przykładowa 1, 00-000 Miasto. Treść zastępcza." },
];

export const posts: Post[] = [
  { slug: "jaki-laptop-do-pracy", title: "Jaki laptop do pracy zdalnej", excerpt: "Ekran, waga i bateria ważniejsze niż procesor.", publishedAt: "2026-11-10", image: placeholderImage("Laptop", 220, "laptop", 800, 560) },
  { slug: "anc-jak-dziala", title: "Jak działa redukcja szumów", excerpt: "Mikrofony, przeciwfaza i dlaczego nie działa na głosy.", publishedAt: "2026-10-15", image: placeholderImage("Słuchawki", 260, "headphones", 800, 560) },
  { slug: "ile-pamieci-w-telefonie", title: "Ile pamięci w telefonie wystarczy", excerpt: "128, 256 czy 512 GB — liczymy zdjęcia i aplikacje.", publishedAt: "2026-09-12", image: placeholderImage("Smartfon", 215, "phone", 800, 560) },
];
