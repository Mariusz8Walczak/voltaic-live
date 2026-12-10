import { data } from "react-router";
import type { Route } from "./+types/api.cart";
import { cartCookie, commerce, getCartId } from "../lib/commerce.server";

type Payload =
  | { intent: "add"; variantId: string; quantity: number }
  | { intent: "update"; lineId: string; quantity: number }
  | { intent: "remove"; lineId: string }
  | { intent: "coupon"; code: string };

export async function action({ request }: Route.ActionArgs) {
  const body = (await request.json()) as Payload;
  const cartId = await getCartId(request);
  let cart;
  switch (body.intent) {
    case "add":
      cart = await commerce.addToCart(cartId, body.variantId, Math.max(1, Number(body.quantity) || 1));
      break;
    case "update":
      if (!cartId) throw data({ error: "no cart" }, { status: 400 });
      cart = await commerce.updateLine(cartId, body.lineId, Number(body.quantity));
      break;
    case "remove":
      if (!cartId) throw data({ error: "no cart" }, { status: 400 });
      cart = await commerce.removeLine(cartId, body.lineId);
      break;
    case "coupon":
      if (!cartId) throw data({ error: "no cart" }, { status: 400 });
      cart = await commerce.applyCoupon(cartId, body.code);
      break;
    default:
      throw data({ error: "unknown intent" }, { status: 400 });
  }
  return data({ ok: true, itemCount: cart.itemCount }, { headers: { "Set-Cookie": await cartCookie.serialize(cart.id) } });
}
