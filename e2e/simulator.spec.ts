import { expect, test, type Page } from "@playwright/test";

/**
 * Full order through the real chain (storefront -> Saleor -> saleor-stripe-payments -> transactionProcess ->
 * checkoutComplete) with the payments app's Stripe SIMULATOR standing in for Stripe.js and the bank.
 * Needs: docker-compose.simulator.yml up, storefront started with STRIPE_SIMULATOR_URL, E2E_SIMULATOR=1.
 * SALEOR_API_URL + SALEOR_ADMIN_EMAIL/PASSWORD (from .env) let the test check the order in Saleor itself.
 */
test.skip(process.env.E2E_SIMULATOR !== "1", "set E2E_SIMULATOR=1 with the simulator stack running");

async function toPayment(page: Page) {
  await page.goto("/products/ohmline-65w-usb-c-gan-charger", { waitUntil: "networkidle" });
  const added = page.waitForResponse((r) => r.url().includes("/api/cart") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await added;
  await page.goto("/checkout", { waitUntil: "networkidle" });
  const edit = page.getByRole("button", { name: /Edit/ });
  if (await edit.isVisible()) await edit.click();
  for (const [label, value] of [["Email", "sim-shopper@example.com"], ["First name", "Alex"], ["Last name", "Rivera"], ["Street address", "1200 Example Ave"], ["City", "Columbus"], ["ZIP code", "43215"]] as const) {
    await page.getByLabel(label).fill(value);
  }
  await page.getByLabel("State").selectOption("OH");
  await page.getByRole("button", { name: "Continue to shipping" }).click();
  await page.getByRole("radio", { name: /Standard/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Shipping set to Standard" })).toBeVisible();
  await page.getByRole("checkbox", { name: /I agree to the Terms/ }).check();
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.getByRole("heading", { name: /Stripe simulator/ })).toBeVisible({ timeout: 30_000 });
}

async function saleorOrder(number: string) {
  const api = process.env.SALEOR_API_URL ?? "http://127.0.0.1:8000/graphql/";
  const gql = async (query: string, variables: Record<string, unknown>, token?: string) =>
    (await (await fetch(api, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ query, variables }) })).json()) as any;
  const { SALEOR_ADMIN_EMAIL: e, SALEOR_ADMIN_PASSWORD: p } = process.env;
  if (!e || !p) throw new Error("SALEOR_ADMIN_EMAIL / SALEOR_ADMIN_PASSWORD are not set: run `set -a; . ./.env; set +a` first");
  const tok = await gql("mutation($e:String!,$p:String!){ tokenCreate(email:$e,password:$p){ token } }", { e, p });
  if (!tok.data?.tokenCreate?.token) throw new Error(`Saleor staff login failed: ${JSON.stringify(tok.errors ?? tok.data)}`);
  const r = await gql("query($n:[String!]){ orders(first:1, filter:{numbers:$n}){ edges{ node{ number chargeStatus status userEmail metadata{ key value } } } } }", { n: [number] }, tok.data.tokenCreate.token);
  return r.data.orders.edges[0]?.node;
}

test("decline, then a successful payment places a paid order visible in Saleor", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await toPayment(page);

  await page.getByRole("button", { name: "Simulate a declined card" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /not completed/ })).toBeFocused();
  await expect(page).toHaveURL(/\/checkout/);

  await page.getByRole("button", { name: /Simulate successful payment/ }).click();
  await expect(page).toHaveURL(/\/thank-you\/\d+/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: /order is confirmed/ })).toBeVisible();
  await expect(page.getByText(/VOLTAIC\* CHK [0-9A-F]{6}/)).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/order-confirmation.png", fullPage: true });

  const number = page.url().split("/").pop()!;
  const order = await saleorOrder(number);
  expect(order).toMatchObject({ number, chargeStatus: "FULL", userEmail: "sim-shopper@example.com" });
  expect(order.metadata.map((m: { key: string }) => m.key)).toContain("terms_accepted_at");
  expect(errors).toEqual([]);
});
