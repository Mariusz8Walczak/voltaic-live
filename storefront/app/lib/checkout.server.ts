import { createHash } from "node:crypto";
import { createCookie, redirect } from "react-router";
import { OrderNotCreatedError, PaymentNotCompletedError, finalizeCheckout, toMinor, type RawCheckout } from "@voltaic/commerce-client-saleor";
import { cartCookie, saleor } from "./commerce.server";
import { urls } from "./paths";

/**
 * Server half of the Saleor + Stripe checkout:
 *   contact/address -> shipping method -> terms + paymentGatewayInitialize -> transactionInitialize (payments app
 *   creates the PaymentIntent, returns client_secret) -> browser confirms with the Stripe Payment Element ->
 *   transactionProcess (app reads the PaymentIntent) -> checkoutComplete -> confirmation page.
 * No Stripe secret ever reaches this process: the payments app owns the Stripe secret key.
 */

/** Saleor app id of saleor-stripe-payments (its manifest `id`). */
export const PAYMENT_GATEWAY_ID = process.env.PAYMENT_GATEWAY_ID ?? "saleor.app.stripe-payments";
/** Shortened statement descriptor of the Stripe account (Stripe dashboard setting), shown on the confirmation page. */
export const STATEMENT_PREFIX = (process.env.STATEMENT_DESCRIPTOR_PREFIX ?? "VOLTAIC").toUpperCase();

const cookieSecrets = process.env.COOKIE_SECRET ? [process.env.COOKIE_SECRET] : undefined;
const secure = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";
/** The just-placed order, for the confirmation page only (signed when COOKIE_SECRET is set). */
export const orderCookie = createCookie("last_order", { path: "/", httpOnly: true, sameSite: "lax", secure, maxAge: 60 * 60, ...(cookieSecrets ? { secrets: cookieSecrets } : {}) });

export interface PlacedOrder {
  number: string;
  email: string | null;
  total: { amount: number; currency: string };
  statementDescriptor: string;
  paymentStatus: string;
}

/**
 * Same suffix rule as saleor-stripe-payments (`statement_descriptor_suffix`): a checkout-sourced PaymentIntent gets
 * "CHK" + the first 6 hex chars of sha256(checkout id). Keep in sync with that app.
 */
export function statementSuffix(checkoutId: string): string {
  return `CHK ${createHash("sha256").update(checkoutId).digest("hex").toUpperCase().slice(0, 6)}`;
}

export { US_STATES, saleorFieldToForm, validateContact, type ContactForm, type FieldErrors } from "./checkout-shared";

export function requireSaleor() {
  if (!saleor) throw new Response("Checkout needs SALEOR_API_URL", { status: 503 });
  return saleor;
}

/** Idempotency key for transactionInitialize: same checkout + same amount = same Saleor transaction / PaymentIntent. */
export function transactionKey(c: RawCheckout): string {
  return createHash("sha256").update(`${c.id}:${toMinor(c.totalPrice.gross.amount)}:${c.totalPrice.gross.currency}`).digest("hex").slice(0, 40);
}

/**
 * After the browser confirmed the payment: let the payments app re-read the PaymentIntent (transactionProcess), then
 * turn the checkout into an order. Redirects to the confirmation page with the order in a short-lived cookie.
 */
export async function finalizeOrder(checkoutId: string, transactionId: string): Promise<Response> {
  const client = requireSaleor();
  // Throws PaymentNotCompletedError (shopper may retry the payment) or OrderNotCreatedError (paid: must not pay again).
  const order = await finalizeCheckout(client, checkoutId, transactionId);
  const placed: PlacedOrder = {
    number: order.number,
    email: order.email,
    total: { amount: toMinor(order.total.amount), currency: order.total.currency },
    statementDescriptor: `${STATEMENT_PREFIX}* ${statementSuffix(checkoutId)}`,
    paymentStatus: order.chargeStatus,
  };
  const headers = new Headers();
  headers.append("Set-Cookie", await orderCookie.serialize(placed));
  headers.append("Set-Cookie", await cartCookie.serialize("", { maxAge: 0 }));
  return redirect(urls.thankYou(order.number), { headers });
}

/** How a failed finalize step is shown: "retry-payment" lets the shopper pay again, "paid" must never offer that. */
export type FinalizeFailure = { kind: "retry-payment" | "paid"; message: string; transactionId: string; clientSecret?: string | null };

export function finalizeFailure(e: unknown, transactionId: string): FinalizeFailure {
  if (e instanceof PaymentNotCompletedError) return { kind: "retry-payment", message: e.message, transactionId, clientSecret: e.clientSecret };
  if (e instanceof OrderNotCreatedError) return { kind: "paid", message: e.message, transactionId };
  // Unknown failure after the browser confirmed a payment: assume the money may have moved.
  return { kind: "paid", message: "We couldn't confirm your order. Please don't pay again: use \"Finish my order\" or contact us.", transactionId };
}

/**
 * Local development only: base URL of the Stripe simulator shipped with saleor-stripe-payments (scripts/fake_stripe.py).
 * When set, the payment step offers "simulate success / decline" instead of the Stripe Payment Element, because
 * Stripe.js cannot talk to a simulator. Never set in docker-compose.prod.yml.
 */
export const STRIPE_SIMULATOR_URL = process.env.NODE_ENV === "production" ? undefined : process.env.STRIPE_SIMULATOR_URL;

/** Ask the simulator to do what the shopper's browser + bank would do: confirm (or decline) the PaymentIntent. */
export async function simulateConfirm(paymentIntentId: string, outcome: "success" | "declined"): Promise<void> {
  if (!STRIPE_SIMULATOR_URL) throw new Error("Stripe simulator is not configured");
  const res = await fetch(`${STRIPE_SIMULATOR_URL}/_sim/payment_intents/${encodeURIComponent(paymentIntentId)}/confirm?outcome=${outcome}`, { method: "POST" });
  if (!res.ok) throw new Error(`Simulator answered ${res.status}`);
}
