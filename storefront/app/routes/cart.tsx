import { CartPage } from "@ecomm/template-atelier";
import { t } from "../lib/i18n";
import { shopConfig } from "../lib/shop.config";

export function meta() {
  return [{ title: `${t("cart.title")} — ${shopConfig.name}` }, { name: "robots", content: "noindex" }];
}

export default function CartRoute() {
  return <CartPage />;
}
