import { expect, test, type Page } from "@playwright/test";

/** Cart with one product, contact + address + shipping saved; leaves the page on /checkout. */
async function readyCheckout(page: Page) {
  await page.goto("/products/ohmline-65w-usb-c-gan-charger", { waitUntil: "networkidle" });
  const added = page.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await added;
  await page.goto("/checkout", { waitUntil: "networkidle" });
  const edit = page.getByRole("button", { name: /Edit/ });
  if (await edit.isVisible()) await edit.click();
  await page.getByLabel("Email").fill("shopper@example.com");
  await page.getByLabel("First name").fill("Alex");
  await page.getByLabel("Last name").fill("Rivera");
  await page.getByLabel("Street address").fill("1200 Example Ave");
  await page.getByLabel("City").fill("Columbus");
  await page.getByLabel("State").selectOption("OH");
  await page.getByLabel("ZIP code").fill("43215");
  await page.getByRole("button", { name: "Continue to shipping" }).click();
  await page.getByRole("radio", { name: /Standard/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Shipping set to Standard" })).toBeVisible();
}

test.describe("payment return states (no Stripe keys needed)", () => {
  test("a failed 3-D Secure redirect says the card was not charged and keeps the payment step", async ({ page }) => {
    await readyCheckout(page);
    await page.goto("/checkout?transaction=VHJhbnNhY3Rpb25JdGVtOjA=&redirect_status=failed", { waitUntil: "networkidle" });
    await expect(page.getByRole("alert").filter({ hasText: "was not charged" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Payment/ })).toBeVisible();
  });

  test("a 'succeeded' return that Saleor cannot confirm is surfaced, not swallowed", async ({ page }) => {
    await readyCheckout(page);
    await page.goto("/checkout?transaction=VHJhbnNhY3Rpb25JdGVtOjA=&redirect_status=succeeded", { waitUntil: "networkidle" });
    // The checkout is unpaid in Saleor, so this is "payment not completed" (card not charged), shown as an alert.
    await expect(page.getByRole("alert").filter({ hasText: /not completed/ })).toBeVisible();
  });

  test("shipping radios keep keyboard focus while the choice is saved", async ({ page }) => {
    await readyCheckout(page);
    const standard = page.getByRole("radio", { name: /Standard/ });
    await standard.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: /Express/ })).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: "Shipping set to Express" })).toBeVisible();
    await expect(page.getByRole("radio", { name: /Express/ })).toBeFocused();
  });
});

/**
 * Real Stripe test-mode payments. Needs STRIPE_* test keys in the payments app and the app installed in Saleor;
 * run with E2E_EXPECT_PAYMENTS=1. Not executed in this repo's CI-less setup until keys exist.
 */
test.describe("Stripe test cards", () => {
  test.skip(process.env.E2E_EXPECT_PAYMENTS !== "1", "set E2E_EXPECT_PAYMENTS=1 with Stripe test keys configured");

  async function payWith(page: Page, card: string) {
    await readyCheckout(page);
    await page.getByRole("checkbox", { name: /I agree to the Terms/ }).check();
    await page.getByRole("button", { name: "Continue to payment" }).click();
    const frame = page.frameLocator('iframe[title="Secure payment input frame"]').first();
    await frame.locator('input[name="number"]').fill(card);
    await frame.locator('input[name="expiry"]').fill("12 / 34");
    await frame.locator('input[name="cvc"]').fill("123");
    const zip = frame.locator('input[name="postalCode"]');
    if (await zip.isVisible().catch(() => false)) await zip.fill("43215");
    await page.getByRole("button", { name: /^Pay / }).click();
  }

  test("4242 places an order and explains the statement descriptor", async ({ page }) => {
    await payWith(page, "4242424242424242");
    await expect(page).toHaveURL(/\/thank-you\/\d+/, { timeout: 60_000 });
    await expect(page.getByRole("heading", { name: /order is confirmed/ })).toBeVisible();
    await expect(page.getByText(/VOLTAIC\* CHK [0-9A-F]{6}/)).toBeVisible();
  });

  test("a declined card shows an accessible error and no order", async ({ page }) => {
    await payWith(page, "4000000000000002");
    const alert = page.getByRole("alert").filter({ hasText: /declined/i });
    await expect(alert).toBeVisible({ timeout: 30_000 });
    await expect(page).toHaveURL(/\/checkout/);
  });
});
