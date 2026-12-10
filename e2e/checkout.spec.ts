import { expect, test } from "@playwright/test";

/**
 * Checkout up to the payment step. Without Stripe test keys the payments app (or its absence) makes the page show the
 * "payments not configured" state; with keys the Stripe Payment Element appears. E2E_EXPECT_PAYMENTS=1 requires the latter.
 */
test("checkout: address -> shipping -> payment step", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto("/products/ohmline-65w-usb-c-gan-charger", { waitUntil: "networkidle" });
  const added = page.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  expect((await added).ok()).toBe(true);
  await page.goto("/checkout", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: "Checkout" })).toBeVisible();

  // Server-side validation with an accessible error summary.
  const edit = page.getByRole("button", { name: /Edit/ });
  if (await edit.isVisible()) await edit.click();
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Continue to shipping" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Please fix" })).toBeFocused();

  await page.getByLabel("Email").fill("shopper@example.com");
  await page.getByLabel("First name").fill("Alex");
  await page.getByLabel("Last name").fill("Rivera");
  await page.getByLabel("Street address").fill("1200 Example Ave");
  await page.getByLabel("City").fill("Columbus");
  await page.getByLabel("State").selectOption("OH");
  await page.getByLabel("ZIP code").fill("43215");
  await page.getByRole("button", { name: "Continue to shipping" }).click();

  await page.getByRole("radio", { name: /Express/ }).click();
  await expect(page.getByRole("radio", { name: /Express/ })).toBeChecked();
  await expect(page.getByText("$19.99").first()).toBeVisible();
  await page.getByRole("checkbox", { name: /I agree to the Terms/ }).check();
  await page.getByRole("button", { name: "Continue to payment" }).click();

  const notConfigured = page.getByRole("heading", { name: "Payments are not configured on this server yet" });
  const stripeFrame = page.locator('iframe[title*="payment" i]').first();
  const simulator = page.getByRole("heading", { name: /Stripe simulator/ });
  await expect(notConfigured.or(stripeFrame).or(simulator)).toBeVisible({ timeout: 30_000 });
  if (process.env.E2E_EXPECT_PAYMENTS === "1") await expect(stripeFrame).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/checkout-payment-step.png", fullPage: true });

  // Stripe.js may log its own warnings over http; only our errors count.
  expect(errors.filter((e) => !/stripe/i.test(e)), errors.join("\n")).toEqual([]);
});
