import { Link } from "react-router";
import { formatMoney } from "@ecomm/storefront-kit";
import type { Route } from "./+types/thanks";
import { orderCookie, type PlacedOrder } from "../lib/checkout.server";
import { shopConfig } from "../lib/shop.config";
import { urls } from "../lib/paths";
import styles from "../components/checkout.module.css";

export function meta() {
  return [{ title: `Order confirmed — ${shopConfig.name}` }, { name: "robots", content: "noindex" }];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const placed = (await orderCookie.parse(request.headers.get("Cookie"))) as PlacedOrder | null;
  // The order details are only shown to the browser that placed the order (short-lived httpOnly cookie).
  return { orderNumber: params.orderId, order: placed && placed.number === params.orderId ? placed : null };
}

export default function Thanks({ loaderData }: Route.ComponentProps) {
  const { orderNumber, order } = loaderData;
  return (
    <div className={styles.thanks}>
      <p className={styles.note}>Demo store — Stripe test mode, no real charges</p>
      <h1>Thank you, your order is confirmed</h1>
      <p>
        Order <strong>#{orderNumber}</strong>
        {order?.email ? <> · confirmation goes to <strong>{order.email}</strong></> : null}
        {order ? <> · total <strong>{formatMoney(order.total, shopConfig.locale)}</strong></> : null}
      </p>

      {order ? (
        <section className={styles.card} aria-labelledby="statement-h">
          <h2 id="statement-h">How this charge appears on your card statement</h2>
          <p className={styles.statement}>{order.statementDescriptor}</p>
          <ul>
            <li>
              <strong>{order.statementDescriptor.split("*")[0]}</strong> is the store name registered with our payment processor; the
              part after <code>*</code> is a reference unique to this purchase, so you can match the line to order #{orderNumber}.
            </li>
            <li>Your bank may first show a pending authorization; it turns into the final charge within a few days. Banks sometimes shorten or reformat the text.</li>
            <li>Refunds appear as a separate credit line with the same name, usually within 5–10 business days.</li>
            <li>
              Don't recognize a charge? Contact us with the reference before disputing it with your bank: we can refund immediately, while a card
              dispute (chargeback) usually takes weeks to resolve.
            </li>
          </ul>
        </section>
      ) : (
        <p>We've received your order. The order details are shown only in the browser session that placed it.</p>
      )}

      <p className={styles.note}>This is a portfolio demo: nothing ships and no real card is charged.</p>
      <Link to={urls.home} className={styles.primary} style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
        Continue shopping
      </Link>
    </div>
  );
}
