import { useEffect, useRef, useState, type FormEvent } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js/pure";
import styles from "./checkout.module.css";

interface Props {
  clientSecret: string;
  publishableKey: string;
  transactionId: string;
  amountLabel: string;
  busy: boolean;
  /** Called after Stripe confirmed the payment in the browser (succeeded / processing / authorized). */
  onConfirmed: () => void;
}

/** Stripe Payment Element bound to the PaymentIntent the payments app created (client_secret from transactionInitialize). */
export function StripePayment(props: Props) {
  // loadStripe from /pure injects js.stripe.com only when the payment step is reached.
  const [stripePromise] = useState(() => loadStripe(props.publishableKey));
  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret: props.clientSecret,
        appearance: {
          theme: "stripe",
          variables: { colorPrimary: "#0f172a", colorDanger: "#b91c1c", borderRadius: "8px", fontFamily: '"Segoe UI", Roboto, system-ui, sans-serif' },
        },
      }}
    >
      <PayForm {...props} />
    </Elements>
  );
}

function PayForm({ transactionId, amountLabel, busy, onConfirmed }: Props) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ready, setReady] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);
    // 3-D Secure runs in Stripe's modal; a redirect-based method comes back to /checkout?transaction=... (loader finalizes).
    const returnUrl = new URL(window.location.href);
    returnUrl.search = new URLSearchParams({ transaction: transactionId }).toString();
    const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: { return_url: returnUrl.toString() },
    });
    if (stripeError) {
      setError(stripeError.message ?? "Your payment could not be completed. Please try another card.");
      setSubmitting(false);
      return;
    }
    if (paymentIntent && ["succeeded", "processing", "requires_capture"].includes(paymentIntent.status)) {
      onConfirmed();
      return;
    }
    setError("Your payment was not completed. Please try again or use another card.");
    setSubmitting(false);
  };

  return (
    <form onSubmit={submit} className={styles.payForm} aria-describedby="pay-note">
      <PaymentElement onReady={() => setReady(true)} options={{ layout: "tabs" }} />
      {error ? (
        <p ref={errorRef} tabIndex={-1} role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      <button type="submit" className={styles.payButton} disabled={!stripe || !ready || submitting || busy}>
        {submitting || busy ? "Processing…" : `Pay ${amountLabel}`}
      </button>
      <p id="pay-note" className={styles.note}>
        Stripe test mode: use card 4242 4242 4242 4242, any future date, any CVC. No real money moves.
      </p>
    </form>
  );
}
