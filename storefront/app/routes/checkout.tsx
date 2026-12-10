import { useEffect, useId, useRef, useState } from "react";
import { data, redirect, useActionData, useFetcher } from "react-router";
import { formatMoney } from "@ecomm/storefront-kit";
import { SaleorError } from "@voltaic/commerce-client-saleor";
import type { Route } from "./+types/checkout";
import { commerce, getCartId } from "../lib/commerce.server";
import { PAYMENT_GATEWAY_ID, STRIPE_SIMULATOR_URL, finalizeFailure, finalizeOrder, requireSaleor, simulateConfirm, transactionKey, type FinalizeFailure } from "../lib/checkout.server";
import { US_STATES, saleorFieldToForm, validateContact, type ContactForm, type FieldErrors } from "../lib/checkout-shared";
import { shopConfig } from "../lib/shop.config";
import { urls } from "../lib/paths";
import { StripePayment } from "../components/StripePayment";
import styles from "../components/checkout.module.css";

export function meta() {
  return [{ title: `Checkout — ${shopConfig.name}` }, { name: "robots", content: "noindex" }];
}

const money = (amount: number) => formatMoney({ amount, currency: shopConfig.currency }, shopConfig.locale);

export async function loader({ request }: Route.LoaderArgs) {
  const client = requireSaleor();
  const cartId = await getCartId(request);
  if (!cartId) throw redirect(urls.cart);
  const url = new URL(request.url);
  // Return from a redirect-based payment method (3-D Secure fallback): finish the order server-side.
  const transaction = url.searchParams.get("transaction");
  const redirectStatus = url.searchParams.get("redirect_status");
  let returnFailure: FinalizeFailure | null = null;
  if (transaction && redirectStatus === "succeeded") {
    try {
      throw await finalizeOrder(cartId, transaction);
    } catch (e) {
      if (e instanceof Response) throw e;
      // Never swallow this: the shopper has just paid (or may have) and needs to know what happened and what to do.
      returnFailure = finalizeFailure(e, transaction);
    }
  } else if (transaction && redirectStatus) {
    returnFailure = { kind: "retry-payment", message: "The payment was not completed (the bank check was cancelled or failed). Your card was not charged; please try again.", transactionId: transaction };
  }
  const checkout = await client.getCheckout(cartId);
  // An empty/missing checkout normally means "go back to the cart", except after a paid-but-unconfirmed return.
  if ((!checkout || checkout.lines.length === 0) && returnFailure?.kind !== "paid") throw redirect(urls.cart);
  const cart = await commerce.getCart(cartId);
  const a = checkout?.shippingAddress;
  const contact: Partial<ContactForm> = {
    email: checkout?.email ?? "",
    firstName: a?.firstName ?? "",
    lastName: a?.lastName ?? "",
    streetAddress1: a?.streetAddress1 ?? "",
    streetAddress2: a?.streetAddress2 ?? "",
    city: a?.city ?? "",
    postalCode: a?.postalCode ?? "",
    countryArea: a?.countryArea ?? "",
    phone: a?.phone ?? "",
  };
  const shippingMethods = a ? await commerce.getShippingMethods(cartId) : [];
  return {
    cart,
    contact,
    hasContact: Boolean(a && checkout?.email),
    shippingMethods,
    selectedMethodId: checkout?.deliveryMethod?.id ?? null,
    returnFailure,
  };
}

type Body =
  | { intent: "contact"; contact: ContactForm }
  | { intent: "shipping"; methodId: string }
  | { intent: "pay"; terms: boolean }
  | { intent: "complete"; transactionId: string }
  | { intent: "simulate"; transactionId: string; paymentIntentId: string; outcome: "success" | "declined" };

type PaymentState =
  | { status: "ready"; clientSecret: string; publishableKey: string; transactionId: string; paymentIntentId: string | null; amount: number; simulated: boolean }
  | { status: "not-configured"; reason: string };

type ActionResult = { ok?: boolean; fieldErrors?: FieldErrors; formError?: string; payment?: PaymentState; failure?: FinalizeFailure };

/**
 * Shopper-facing problems (validation, declined steps) come back as 200 with `fieldErrors` / `formError`: they are
 * expected outcomes rendered in the page, and non-2xx fetches would log browser console errors.
 */
export async function action({ request }: Route.ActionArgs) {
  const client = requireSaleor();
  const cartId = await getCartId(request);
  if (!cartId) return data<ActionResult>({ formError: "Your cart has expired. Please add the products again." });
  // JSON from the enhanced page; a plain form post when the contact form is submitted before JavaScript loaded.
  const isForm = !request.headers.get("content-type")?.includes("application/json");
  const body: Body = isForm ? { intent: "contact", contact: contactFromForm(await request.formData()) } : ((await request.json()) as Body);
  try {
    switch (body.intent) {
      case "contact": {
        const fieldErrors = validateContact(body.contact);
        if (Object.keys(fieldErrors).length) return data<ActionResult>({ fieldErrors });
        await client.updateContact(cartId, { ...body.contact, country: "US" });
        if (isForm) throw redirect(urls.checkout);
        return { ok: true } satisfies ActionResult;
      }
      case "shipping":
        await client.setShipping(cartId, body.methodId);
        return { ok: true } satisfies ActionResult;
      case "pay": {
        if (!body.terms) return data<ActionResult>({ formError: "Please accept the Terms of Service to continue." });
        const checkout = await client.getCheckout(cartId);
        if (!checkout?.deliveryMethod?.id) return data<ActionResult>({ formError: "Please choose a shipping method." });
        // Dispute evidence later: the payments app reads this key from the order metadata (copied from the checkout).
        await client.setCheckoutMetadata(cartId, { terms_accepted_at: new Date().toISOString() });
        const gateway = await client.initializeGateway(cartId, PAYMENT_GATEWAY_ID);
        const publishableKey = typeof gateway.data?.publishableKey === "string" ? gateway.data.publishableKey : null;
        if (!gateway.available || !publishableKey) {
          return { payment: { status: "not-configured", reason: gateway.error ?? "The payments app returned no Stripe publishable key." } } satisfies ActionResult;
        }
        const tx = await client.initializeTransaction(cartId, PAYMENT_GATEWAY_ID, {}, transactionKey(checkout));
        const txData = (tx.data ?? {}) as { clientSecret?: string; publishableKey?: string };
        if (!tx.transactionId || !txData.clientSecret) {
          return data<ActionResult>({ formError: tx.eventMessage || "We couldn't start the payment. Please try again." });
        }
        const amount = Math.round(checkout.totalPrice.gross.amount * 100);
        return {
          payment: {
            status: "ready", clientSecret: txData.clientSecret, publishableKey: txData.publishableKey ?? publishableKey, transactionId: tx.transactionId,
            paymentIntentId: tx.pspReference, amount, simulated: Boolean(STRIPE_SIMULATOR_URL),
          },
        } satisfies ActionResult;
      }
      case "simulate":
        // Dev-only stand-in for Stripe.js + the bank (see STRIPE_SIMULATOR_URL); then exactly the real finalize path.
        if (!STRIPE_SIMULATOR_URL) return data<ActionResult>({ formError: "Simulator not available." });
        await simulateConfirm(body.paymentIntentId, body.outcome);
        try {
          return await finalizeOrder(cartId, body.transactionId);
        } catch (e) {
          if (e instanceof Response) throw e;
          return { failure: finalizeFailure(e, body.transactionId) } satisfies ActionResult;
        }
      case "complete":
        try {
          return await finalizeOrder(cartId, body.transactionId);
        } catch (e) {
          if (e instanceof Response) throw e;
          return { failure: finalizeFailure(e, body.transactionId) } satisfies ActionResult;
        }
    }
  } catch (e) {
    if (e instanceof Response) throw e;
    if (e instanceof SaleorError) {
      const field = saleorFieldToForm(e.field);
      if (body.intent === "contact" && field) return data<ActionResult>({ fieldErrors: { [field]: e.message } });
      return data<ActionResult>({ formError: e.message });
    }
    throw e;
  }
  return data<ActionResult>({ formError: "Unknown step." });
}

function contactFromForm(fd: FormData): ContactForm {
  const get = (k: keyof ContactForm) => String(fd.get(k) ?? "").trim();
  return {
    email: get("email"), firstName: get("firstName"), lastName: get("lastName"), phone: get("phone"),
    streetAddress1: get("streetAddress1"), streetAddress2: get("streetAddress2"), city: get("city"),
    countryArea: get("countryArea"), postalCode: get("postalCode"),
  };
}

// ---------------------------------------------------------------- UI

function useFocusWhen<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (dep) ref.current?.focus();
  }, [dep]);
  return ref;
}

interface FieldProps {
  name: keyof ContactForm;
  label: string;
  value: string;
  error?: string | undefined;
  type?: string;
  autoComplete: string;
  required?: boolean;
  hint?: string;
  inputMode?: "numeric" | "tel" | "email";
}

function Field(props: FieldProps) {
  const id = useId();
  const describedBy = [props.hint ? `${id}-hint` : "", props.error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {props.label}
        {props.required === false ? <span className={styles.optional}> (optional)</span> : null}
      </label>
      {props.hint ? <span id={`${id}-hint`} className={styles.hint}>{props.hint}</span> : null}
      <input
        id={id}
        name={props.name}
        type={props.type ?? "text"}
        defaultValue={props.value}
        autoComplete={props.autoComplete}
        required={props.required !== false}
        inputMode={props.inputMode}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={describedBy}
        className={styles.input}
      />
      {props.error ? <span id={`${id}-err`} className={styles.fieldError}>{props.error}</span> : null}
    </div>
  );
}

export default function CheckoutRoute({ loaderData }: Route.ComponentProps) {
  const { cart, contact, hasContact, shippingMethods } = loaderData;
  const contactFetcher = useFetcher<ActionResult>();
  const shippingFetcher = useFetcher<ActionResult>();
  const payFetcher = useFetcher<ActionResult>();
  const completeFetcher = useFetcher<ActionResult>();
  const [editContact, setEditContact] = useState(!hasContact);
  // Optimistic shipping choice while the delivery method is saved.
  const pendingMethod = (shippingFetcher.json as { methodId?: string } | undefined)?.methodId;
  const selectedMethodId = pendingMethod ?? loaderData.selectedMethodId;
  const [terms, setTerms] = useState(false);
  const stateId = useId();

  useEffect(() => {
    if (contactFetcher.state === "idle" && contactFetcher.data?.ok) setEditContact(false);
  }, [contactFetcher.state, contactFetcher.data]);

  const send = (f: { submit: typeof contactFetcher.submit }, payload: Body) => void f.submit(payload as never, { method: "post", encType: "application/json" });
  const nativeResult = useActionData<ActionResult>();
  const fieldErrors: FieldErrors = contactFetcher.data?.fieldErrors ?? nativeResult?.fieldErrors ?? {};
  const errorList = Object.entries(fieldErrors);
  const errorSummaryRef = useFocusWhen<HTMLDivElement>(contactFetcher.data?.fieldErrors ?? nativeResult?.fieldErrors);
  const formError = completeFetcher.data?.formError ?? payFetcher.data?.formError ?? shippingFetcher.data?.formError ?? contactFetcher.data?.formError;
  const formErrorRef = useFocusWhen<HTMLParagraphElement>(formError);
  const failure = completeFetcher.data?.failure ?? loaderData.returnFailure;
  const failureRef = useFocusWhen<HTMLDivElement>(failure);
  const shippingSaving = shippingFetcher.state !== "idle";
  const shippingLine = shippingMethods.find((m) => m.id === selectedMethodId);
  const total = cart.total.amount;
  const payment = payFetcher.data?.payment;
  // A prepared payment is for one amount; if the total changed since (address/shipping edits), prepare it again.
  const prepared = payment?.status === "ready" && payment.amount === total && !editContact ? payment : null;
  // After a decline / 3-D Secure the payments app returns a fresh client secret: confirm again with that one.
  const freshSecret = completeFetcher.data?.failure?.kind === "retry-payment" ? completeFetcher.data.failure.clientSecret : null;
  const paymentReady = prepared && freshSecret ? { ...prepared, clientSecret: freshSecret } : prepared;

  const onContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    send(contactFetcher, { intent: "contact", contact: contactFromForm(new FormData(e.currentTarget)) });
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Checkout</h1>
      <div className={styles.layout}>
        <div className={styles.steps}>
          {failure ? (
            <div ref={failureRef} tabIndex={-1} role="alert" className={failure.kind === "paid" ? styles.paidProblem : styles.error}>
              {failure.kind === "paid" ? <h2 className={styles.stepTitle}>Your payment needs one more step</h2> : null}
              <p>{failure.message}</p>
              {failure.kind === "paid" ? (
                <>
                  <p>
                    Next steps: press <strong>Finish my order</strong> to try again (this never charges your card a second time). If it still fails,
                    contact us and mention payment reference <code>{failure.transactionId.slice(-8)}</code>; we will confirm the order or refund it.
                  </p>
                  <button
                    type="button"
                    className={styles.primary}
                    disabled={completeFetcher.state !== "idle"}
                    onClick={() => send(completeFetcher, { intent: "complete", transactionId: failure.transactionId })}
                  >
                    {completeFetcher.state !== "idle" ? "Finishing your order…" : "Finish my order"}
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
          {formError ? <p ref={formErrorRef} tabIndex={-1} role="alert" className={styles.error}>{formError}</p> : null}
          {failure?.kind === "paid" ? null : (<>

          <section className={styles.step} aria-labelledby="step-contact">
            <h2 id="step-contact" className={styles.stepTitle}><span className={styles.stepNo} aria-hidden="true">1</span> Contact and shipping address</h2>
            {editContact ? (
              <form method="post" onSubmit={onContactSubmit} noValidate className={styles.form}>
                {errorList.length ? (
                  <div ref={errorSummaryRef} tabIndex={-1} role="alert" className={styles.errorSummary}>
                    <p>Please fix {errorList.length === 1 ? "this field" : `these ${errorList.length} fields`}:</p>
                    <ul>{errorList.map(([k, msg]) => <li key={k}>{msg}</li>)}</ul>
                  </div>
                ) : null}
                <Field name="email" label="Email" type="email" inputMode="email" autoComplete="email" value={contact.email ?? ""} error={fieldErrors.email} hint="For the order confirmation. Any address works: this is a demo." />
                <div className={styles.row}>
                  <Field name="firstName" label="First name" autoComplete="given-name" value={contact.firstName ?? ""} error={fieldErrors.firstName} />
                  <Field name="lastName" label="Last name" autoComplete="family-name" value={contact.lastName ?? ""} error={fieldErrors.lastName} />
                </div>
                <Field name="streetAddress1" label="Street address" autoComplete="address-line1" value={contact.streetAddress1 ?? ""} error={fieldErrors.streetAddress1} />
                <Field name="streetAddress2" label="Apartment, suite, etc." autoComplete="address-line2" value={contact.streetAddress2 ?? ""} required={false} />
                <div className={styles.row3}>
                  <Field name="city" label="City" autoComplete="address-level2" value={contact.city ?? ""} error={fieldErrors.city} />
                  <div className={styles.field}>
                    <label htmlFor={stateId}>State</label>
                    <select
                      id={stateId}
                      name="countryArea"
                      defaultValue={contact.countryArea ?? ""}
                      autoComplete="address-level1"
                      required
                      aria-invalid={fieldErrors.countryArea ? true : undefined}
                      aria-describedby={fieldErrors.countryArea ? `${stateId}-err` : undefined}
                      className={styles.input}
                    >
                      <option value="">Choose…</option>
                      {US_STATES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                    </select>
                    {fieldErrors.countryArea ? <span id={`${stateId}-err`} className={styles.fieldError}>{fieldErrors.countryArea}</span> : null}
                  </div>
                  <Field name="postalCode" label="ZIP code" inputMode="numeric" autoComplete="postal-code" value={contact.postalCode ?? ""} error={fieldErrors.postalCode} />
                </div>
                <Field name="phone" label="Phone" type="tel" inputMode="tel" autoComplete="tel" value={contact.phone ?? ""} error={fieldErrors.phone} required={false} hint="Only for delivery questions." />
                <p className={styles.note}>We ship within the United States.</p>
                <button type="submit" className={styles.primary} disabled={contactFetcher.state !== "idle"}>
                  {contactFetcher.state !== "idle" ? "Saving…" : "Continue to shipping"}
                </button>
              </form>
            ) : (
              <div className={styles.summaryBox}>
                <p>
                  {contact.email}
                  <br />
                  {contact.firstName} {contact.lastName}, {contact.streetAddress1}
                  {contact.streetAddress2 ? `, ${contact.streetAddress2}` : ""}, {contact.city}, {contact.countryArea} {contact.postalCode}
                </p>
                <button type="button" className={styles.link} onClick={() => setEditContact(true)}>
                  Edit<span className="visually-hidden"> contact and address</span>
                </button>
              </div>
            )}
          </section>

          <section className={styles.step} aria-labelledby="step-shipping">
            <h2 id="step-shipping" className={styles.stepTitle}><span className={styles.stepNo} aria-hidden="true">2</span> Shipping method</h2>
            {!hasContact || editContact ? (
              <p className={styles.muted}>Enter your address first.</p>
            ) : shippingMethods.length === 0 ? (
              <p className={styles.muted}>No shipping methods are available for this address.</p>
            ) : (
              <fieldset className={styles.methods} aria-busy={shippingSaving}>
                <legend className="visually-hidden">Shipping method</legend>
                {shippingMethods.map((m) => (
                  <label key={m.id} className={`${styles.method} ${m.id === selectedMethodId ? styles.methodActive : ""}`}>
                    <input
                      type="radio"
                      name="shipping"
                      value={m.id}
                      checked={m.id === selectedMethodId}
                      onChange={() => send(shippingFetcher, { intent: "shipping", methodId: m.id })}
                    />
                    <span className={styles.methodName}>{m.label}</span>
                    <span>{m.price.amount === 0 ? "Free" : money(m.price.amount)}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {/* Radios stay enabled while saving (disabling them would drop keyboard focus); progress is announced instead. */}
            <p role="status" className={styles.note}>
              {shippingSaving ? "Saving shipping method…" : shippingFetcher.data?.ok && shippingLine ? `Shipping set to ${shippingLine.label}. Order total ${money(total)}.` : ""}
            </p>
          </section>

          <section className={styles.step} aria-labelledby="step-payment">
            <h2 id="step-payment" className={styles.stepTitle}><span className={styles.stepNo} aria-hidden="true">3</span> Payment</h2>
            {!selectedMethodId || editContact ? (
              <p className={styles.muted}>Choose a shipping method first.</p>
            ) : paymentReady?.simulated && paymentReady.paymentIntentId ? (
              <div className={styles.notConfigured} role="group" aria-labelledby="sim-h">
                <h3 id="sim-h">Stripe simulator (local development)</h3>
                <p>
                  This server uses the payments app's local Stripe simulator instead of Stripe. The buttons below do what the shopper's card and bank
                  would do; everything after that (transactionProcess, checkoutComplete, order) is the real flow.
                </p>
                <div className={styles.row}>
                  {(["success", "declined"] as const).map((outcome) => (
                    <button
                      key={outcome}
                      type="button"
                      className={outcome === "success" ? styles.primary : styles.link}
                      disabled={completeFetcher.state !== "idle"}
                      onClick={() => send(completeFetcher, { intent: "simulate", outcome, transactionId: paymentReady.transactionId, paymentIntentId: paymentReady.paymentIntentId! })}
                    >
                      {outcome === "success" ? `Simulate successful payment of ${money(total)}` : "Simulate a declined card"}
                    </button>
                  ))}
                </div>
              </div>
            ) : paymentReady ? (
              <StripePayment
                key={paymentReady.clientSecret}
                clientSecret={paymentReady.clientSecret}
                publishableKey={paymentReady.publishableKey}
                transactionId={paymentReady.transactionId}
                amountLabel={money(total)}
                busy={completeFetcher.state !== "idle"}
                onConfirmed={() => send(completeFetcher, { intent: "complete", transactionId: paymentReady.transactionId })}
              />
            ) : payment?.status === "not-configured" ? (
              <div className={styles.notConfigured} role="status">
                <h3>Payments are not configured on this server yet</h3>
                <p>
                  Card payments run through the <strong>saleor-stripe-payments</strong> app in Stripe test mode. This server has no Stripe test keys
                  yet, so no payment can be taken and no order is created. Browsing, filters and the cart work normally.
                </p>
                <p className={styles.hint}>Technical detail: {payment.reason}</p>
              </div>
            ) : (
              <div className={styles.form}>
                <label className={styles.check}>
                  <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                  <span>
                    I agree to the <a href={urls.page(urls.pages.terms)}>Terms of Service</a> and the <a href={urls.page(urls.pages.privacy)}>Privacy Policy</a>.
                  </span>
                </label>
                <button type="button" className={styles.primary} disabled={!terms || payFetcher.state !== "idle"} onClick={() => send(payFetcher, { intent: "pay", terms })}>
                  {payFetcher.state !== "idle" ? "Preparing secure payment…" : "Continue to payment"}
                </button>
                <p className={styles.note}>Demo store in Stripe test mode: no real charges.</p>
              </div>
            )}
          </section>
          </>)}
        </div>

        <aside className={styles.summary} aria-labelledby="order-summary">
          <h2 id="order-summary" className={styles.summaryTitle}>Order summary</h2>
          <ul className={styles.lines}>
            {cart.lines.map((l) => (
              <li key={l.id} className={styles.line}>
                {l.image ? <img src={l.image.src} alt="" width={56} height={56} loading="lazy" /> : <span />}
                <span className={styles.lineText}>
                  <span className={styles.lineName}>{l.name}</span>
                  {l.optionsLabel ? <span className={styles.muted}>{l.optionsLabel}</span> : null}
                  <span className={styles.muted}>Qty {l.quantity}</span>
                </span>
                <span>{money(l.total.amount)}</span>
              </li>
            ))}
          </ul>
          <dl className={styles.totals}>
            <div><dt>Subtotal</dt><dd>{money(cart.subtotal.amount)}</dd></div>
            <div><dt>Shipping</dt><dd>{shippingLine ? (cart.shipping?.amount === 0 ? "Free" : money(cart.shipping?.amount ?? 0)) : "Next step"}</dd></div>
            <div><dt>Sales tax</dt><dd>{money(0)} <span className={styles.muted}>(not charged in this demo)</span></dd></div>
            <div className={styles.grand}><dt>Total</dt><dd>{money(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
