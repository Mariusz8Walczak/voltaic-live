import type { CompletedOrder, SaleorCheckout } from "./client.js";

type FinalizeClient = Pick<SaleorCheckout, "processTransaction" | "getCheckout" | "completeCheckout">;

/** The card was not charged (declined, abandoned 3-D Secure, still processing): the shopper may try again. */
export class PaymentNotCompletedError extends Error {
  readonly kind = "payment-not-completed" as const;
  /** `*_ACTION_REQUIRED` from the payments app carries a fresh client secret: confirm again with it, then process again. */
  constructor(message: string, readonly clientSecret: string | null = null) {
    super(message);
  }
}

/**
 * The payment went through (or may have) but Saleor did not create the order. The shopper must NOT pay again:
 * retrying `completeCheckout` with the same transaction is safe, and the charge is visible in the dashboard.
 */
export class OrderNotCreatedError extends Error {
  readonly kind = "order-not-created" as const;
}

const PAID_EVENTS = new Set(["CHARGE_SUCCESS", "AUTHORIZATION_SUCCESS"]);
const FAILED_EVENTS = new Set(["CHARGE_FAILURE", "AUTHORIZATION_FAILURE", "CHARGE_ACTION_REQUIRED", "AUTHORIZATION_ACTION_REQUIRED"]);

/**
 * After the browser confirmed a payment: ask the payments app to re-read the PaymentIntent (transactionProcess),
 * then turn the checkout into an order. Saleor's checkout charge status is the source of truth when the process
 * call itself fails or reports something other than success.
 */
export async function finalizeCheckout(client: FinalizeClient, checkoutId: string, transactionId: string): Promise<CompletedOrder> {
  let eventType: string | null = null;
  let eventMessage: string | null = null;
  let clientSecret: string | null = null;
  try {
    const processed = await client.processTransaction(transactionId);
    eventType = processed.eventType;
    eventMessage = processed.eventMessage;
    const d = processed.data as { clientSecret?: unknown } | null;
    clientSecret = typeof d?.clientSecret === "string" ? d.clientSecret : null;
  } catch (e) {
    eventMessage = e instanceof Error ? e.message : String(e);
  }

  if (!eventType || !PAID_EVENTS.has(eventType)) {
    const checkout = await client.getCheckout(checkoutId).catch(() => null);
    const paid = checkout && (checkout.chargeStatus === "FULL" || checkout.chargeStatus === "OVERCHARGED" || checkout.authorizeStatus === "FULL");
    if (!checkout) {
      // Checkout gone: most likely already completed by an earlier request (double submit, page refresh).
      throw new OrderNotCreatedError("We couldn't confirm your order on this page. If your card was charged, the order was placed: please check your email before trying again.");
    }
    if (!paid) {
      const declined = eventType && FAILED_EVENTS.has(eventType);
      throw new PaymentNotCompletedError(
        declined && eventMessage ? `The payment was not completed: ${eventMessage}` : "The payment was not completed. Your card was not charged; please try again or use another card.",
        clientSecret,
      );
    }
  }

  try {
    return await client.completeCheckout(checkoutId);
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    throw new OrderNotCreatedError(`Your payment was received, but we couldn't create the order yet (${detail}). Please don't pay again: use "Finish my order" or contact us.`);
  }
}
