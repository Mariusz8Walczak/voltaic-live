import { type RouteConfig, index, route } from "@react-router/dev/routes";
import { routePaths as p } from "./lib/paths";

// Paths come from the shop language's path table (lib/paths.ts); route files and params are the same in every language.
export default [
  index("routes/home.tsx"),
  route(p.category, "routes/category.tsx", { id: "category" }),
  route(p.search, "routes/category.tsx", { id: "search" }),
  route(p.product, "routes/product.tsx"),
  route(p.cart, "routes/cart.tsx"),
  route(p.checkout, "routes/checkout.tsx"),
  route(p.thankYou, "routes/thanks.tsx"),
  route(p.page, "routes/page.tsx"),
  route(p.cartApi, "routes/api.cart.ts"),
  route(p.pickupPointsApi, "routes/api.pickup-points.ts"),
  route("healthz", "routes/healthz.ts"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
