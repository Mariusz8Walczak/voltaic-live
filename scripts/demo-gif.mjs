// Records the checkout demo as PNG frames: browse -> product -> cart -> checkout -> declined card -> paid order.
// Payment runs through the payments app's Stripe SIMULATOR (docker-compose.simulator.yml), not real Stripe.
// Usage: node scripts/demo-gif.mjs [baseUrl] [framesDir]   then   python scripts/frames_to_gif.py [framesDir]
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://127.0.0.1:5190";
const dir = process.argv[3] ?? "test-results/demo-frames";
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
let n = 0;
const frame = async (caption) => {
  await p.waitForTimeout(400);
  const name = `${String(++n).padStart(2, "0")}__${caption.replace(/[^a-z0-9 .,()-]/gi, "")}.png`;
  await p.screenshot({ path: `${dir}/${name}` });
};

await p.goto(`${base}/`, { waitUntil: "networkidle" });
const consent = p.getByRole("button", { name: "Essential only" });
if (await consent.isVisible()) await consent.click();
await frame("Home page, Saleor catalog");
await p.goto(`${base}/collections/chargers-cables?charger-power-w=31-65w,66-100w&usb-pd=yes`, { waitUntil: "networkidle" });
await frame("Attribute facets from Saleor");
await p.goto(`${base}/products/ohmline-65w-usb-c-gan-charger`, { waitUntil: "networkidle" });
await frame("Product page");
const added = p.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "POST");
await p.getByRole("button", { name: "Add to cart" }).first().click();
await added;
await frame("Added to cart (Saleor checkout)");
await p.goto(`${base}/checkout`, { waitUntil: "networkidle" });
const edit = p.getByRole("button", { name: /Edit/ });
if (await edit.isVisible()) await edit.click();
for (const [label, value] of [["Email", "demo-shopper@example.com"], ["First name", "Alex"], ["Last name", "Rivera"], ["Street address", "1200 Example Ave"], ["City", "Columbus"], ["ZIP code", "43215"]]) {
  await p.getByLabel(label).fill(value);
}
await p.getByLabel("State").selectOption("OH");
await frame("Checkout 1 of 3: contact and US address");
await p.getByRole("button", { name: "Continue to shipping" }).click();
await p.getByRole("radio", { name: /Standard/ }).click();
await p.getByRole("status").filter({ hasText: "Shipping set to Standard" }).waitFor();
await frame("Checkout 2 of 3: shipping method");
await p.getByRole("checkbox", { name: /I agree to the Terms/ }).check();
await p.getByRole("button", { name: "Continue to payment" }).click();
await p.getByRole("heading", { name: /Stripe simulator/ }).waitFor({ timeout: 30_000 });
await frame("Checkout 3 of 3: PaymentIntent created by the payments app");
await p.getByRole("button", { name: "Simulate a declined card" }).click();
await p.getByRole("alert").filter({ hasText: /not completed/ }).waitFor();
await frame("Declined card: focused, accessible error, no order");
await p.getByRole("button", { name: /Simulate successful payment/ }).click();
await p.waitForURL(/\/thank-you\/\d+/, { timeout: 30_000 });
await p.getByRole("heading", { name: /order is confirmed/ }).waitFor();
await frame("Paid order, statement descriptor shown to the shopper");
await b.close();
console.log(`${n} frames in ${dir}`);
