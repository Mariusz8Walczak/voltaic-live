// Captures storefront screenshots into docs/screenshots/ and prints console errors. Usage: node scripts/screenshots.mjs [baseUrl]
import { chromium } from "@playwright/test";
const base = process.argv[2] ?? "http://127.0.0.1:5190";
const pages = [
  ["home", "/"],
  ["category-headphones", "/collections/headphones"],
  ["category-filtered", "/collections/chargers-cables?charger-power-w=31-65w,66-100w&usb-pd=yes"],
  ["product", "/products/arcwave-quiet-700-anc-headphones"],
  ["search", "/search?q=usb"],
];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const errors = [];
p.on("console", (m) => m.type() === "error" && errors.push(`${p.url()}: ${m.text()}`));
p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
for (const [name, path] of pages) {
  await p.goto(base + path, { waitUntil: "networkidle" });
  await p.screenshot({ path: `docs/screenshots/${name}.png`, fullPage: name !== "home" ? false : true });
}
await b.close();
console.log(errors.length ? errors.join("\n") : "no console errors");
