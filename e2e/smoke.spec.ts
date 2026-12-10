import { expect, test, type Page } from "@playwright/test";

/** Collects console errors and uncaught exceptions; every test asserts there are none. */
function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("home -> category -> filter -> product -> add to cart", async ({ page }) => {
  const errors = watchConsole(page);

  await page.goto("/");
  await expect(page.getByText("Demo store — Stripe test mode, no real charges").first()).toBeVisible();
  const consent = page.getByRole("button", { name: "Essential only" });
  if (await consent.isVisible()) await consent.click();

  // Category from the home page tiles.
  await page.getByRole("link", { name: /Headphones\s+\d+ products/ }).first().click();
  await expect(page).toHaveURL(/\/collections\/headphones$/);
  await expect(page.getByRole("heading", { level: 1, name: "Headphones" })).toBeVisible();

  // Facet filter: Noise cancelling = Active (ANC). Count in the facet must match the result count.
  const anc = page.getByRole("link", { name: /Active \(ANC\)\s*\((\d+)\)/ });
  const facetCount = Number((await anc.innerText()).match(/\((\d+)\)/)![1]);
  await anc.click();
  await expect(page).toHaveURL(/anc=yes/);
  await expect(page.getByText(new RegExp(`^${facetCount} products?$`))).toBeVisible();

  // Product page.
  await page.getByRole("link", { name: /Arcwave Quiet 700 ANC Headphones/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Arcwave Quiet 700 ANC Headphones" })).toBeVisible();
  await page.getByRole("radio", { name: "Sand" }).check({ force: true });
  await expect(page.getByText("Color: Sand")).toBeVisible();

  // Add to cart -> cart has the line with the chosen color.
  const added = page.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  expect((await added).ok()).toBe(true);
  await page.goto("/cart");
  await expect(page.getByText("Arcwave Quiet 700 ANC Headphones").first()).toBeVisible();
  await expect(page.getByText(/Sand/).first()).toBeVisible();

  expect(errors, errors.join("\n")).toEqual([]);
});

test("search finds chargers", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/search?q=charger");
  await expect(page.getByRole("link", { name: /Ohmline 65W USB-C GaN Charger/ }).first()).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});
