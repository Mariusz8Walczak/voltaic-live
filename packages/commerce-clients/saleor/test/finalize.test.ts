import { describe, expect, it, vi } from "vitest";
import { finalizeCheckout, OrderNotCreatedError, PaymentNotCompletedError } from "../src/finalize.js";
import { SaleorError } from "../src/client.js";

const order = { id: "o1", number: "17", token: "t", status: "UNCONFIRMED", chargeStatus: "FULL", total: { amount: 68.99, currency: "USD" }, email: "a@example.com" };
const checkout = (chargeStatus: string, authorizeStatus = "NONE") => ({ id: "c1", chargeStatus, authorizeStatus }) as never;
const tx = (eventType: string | null, eventMessage: string | null = null, data: unknown = null) => ({ transactionId: "t1", eventType, eventMessage, pspReference: null, data });

function client(over: Partial<Record<"processTransaction" | "getCheckout" | "completeCheckout", ReturnType<typeof vi.fn>>> = {}) {
  return {
    processTransaction: vi.fn().mockResolvedValue(tx("CHARGE_SUCCESS")),
    getCheckout: vi.fn().mockResolvedValue(checkout("FULL")),
    completeCheckout: vi.fn().mockResolvedValue(order),
    ...over,
  };
}

describe("finalizeCheckout", () => {
  it("completes the checkout after a successful charge without re-reading the checkout", async () => {
    const c = client();
    await expect(finalizeCheckout(c, "c1", "t1")).resolves.toEqual(order);
    expect(c.processTransaction).toHaveBeenCalledWith("t1");
    expect(c.getCheckout).not.toHaveBeenCalled();
  });

  it("accepts an authorization (manual capture) as paid", async () => {
    const c = client({ processTransaction: vi.fn().mockResolvedValue(tx("AUTHORIZATION_SUCCESS")) });
    await expect(finalizeCheckout(c, "c1", "t1")).resolves.toEqual(order);
  });

  it("reports a decline as payment-not-completed and never creates an order", async () => {
    const c = client({ processTransaction: vi.fn().mockResolvedValue(tx("CHARGE_FAILURE", "Your card was declined.")), getCheckout: vi.fn().mockResolvedValue(checkout("NONE")) });
    const err = await finalizeCheckout(c, "c1", "t1").catch((e) => e);
    expect(err).toBeInstanceOf(PaymentNotCompletedError);
    expect(err.message).toContain("Your card was declined.");
    expect(c.completeCheckout).not.toHaveBeenCalled();
  });

  it("passes the fresh client secret of CHARGE_ACTION_REQUIRED back so the browser can confirm again", async () => {
    const c = client({
      processTransaction: vi.fn().mockResolvedValue(tx("CHARGE_ACTION_REQUIRED", "Your card was declined.", { clientSecret: "pi_2_secret_x" })),
      getCheckout: vi.fn().mockResolvedValue(checkout("NONE")),
    });
    const err = await finalizeCheckout(c, "c1", "t1").catch((e) => e);
    expect(err).toBeInstanceOf(PaymentNotCompletedError);
    expect(err.clientSecret).toBe("pi_2_secret_x");
  });

  it("treats an abandoned 3-D Secure challenge as not paid", async () => {
    const c = client({ processTransaction: vi.fn().mockResolvedValue(tx("CHARGE_ACTION_REQUIRED")), getCheckout: vi.fn().mockResolvedValue(checkout("NONE")) });
    await expect(finalizeCheckout(c, "c1", "t1")).rejects.toBeInstanceOf(PaymentNotCompletedError);
  });

  it("trusts Saleor's charge status when transactionProcess errors but the webhook already marked it paid", async () => {
    const c = client({ processTransaction: vi.fn().mockRejectedValue(new SaleorError("timeout")), getCheckout: vi.fn().mockResolvedValue(checkout("FULL")) });
    await expect(finalizeCheckout(c, "c1", "t1")).resolves.toEqual(order);
  });

  it("says 'do not pay again' when the charge succeeded but checkoutComplete failed", async () => {
    const c = client({ completeCheckout: vi.fn().mockRejectedValue(new SaleorError("Insufficient stock")) });
    const err = await finalizeCheckout(c, "c1", "t1").catch((e) => e);
    expect(err).toBeInstanceOf(OrderNotCreatedError);
    expect(err.message).toMatch(/don't pay again/);
  });

  it("handles a checkout that no longer exists (already completed by a double submit) as order-not-created", async () => {
    const c = client({ processTransaction: vi.fn().mockResolvedValue(tx(null)), getCheckout: vi.fn().mockResolvedValue(null) });
    await expect(finalizeCheckout(c, "c1", "t1")).rejects.toBeInstanceOf(OrderNotCreatedError);
    expect(c.completeCheckout).not.toHaveBeenCalled();
  });
});
