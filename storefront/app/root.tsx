import { useCallback, useMemo, useState } from "react";
import { Link, Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse, useFetcher, useRouteLoaderData, type LinkProps } from "react-router";
import { StorefrontProvider, NotFoundPage, Layout as ShopLayout, type CartActions, type LinkComponent } from "@ecomm/template-atelier";
import "@ecomm/template-atelier/tokens/base.css";
import "./lib/preset-styles";
import type { Route } from "./+types/root";
import { commerce, getCartId } from "./lib/commerce.server";
import { preset, t } from "./lib/i18n";
import { shopConfig } from "./lib/shop.config";
import { urls } from "./lib/paths";
import { overrides } from "./overrides/components";

export async function loader({ request }: Route.LoaderArgs) {
  const cartId = await getCartId(request);
  const [categories, cart] = await Promise.all([commerce.listCategories(), cartId ? commerce.getCart(cartId) : Promise.resolve(null)]);
  return { categories, cart, capabilities: commerce.capabilities };
}

const RouterLink: LinkComponent = ({ to, ...rest }) => <Link to={to} prefetch="intent" {...(rest as Omit<LinkProps, "to">)} />;

function Document({ children }: { children: React.ReactNode }) {
  return (
    <html lang={shopConfig.locale.split("-")[0]} data-preset={shopConfig.preset}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
export { Document as Layout };

function Providers({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");
  const fetcher = useFetcher();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const submit = useCallback(
    (payload: Record<string, string | number>) => fetcher.submit(payload, { method: "post", action: urls.cartApi, encType: "application/json" }),
    [fetcher],
  );
  const cartActions = useMemo<CartActions>(
    () => ({
      add: (variantId, quantity) => submit({ intent: "add", variantId, quantity }),
      update: (lineId, quantity) => submit({ intent: "update", lineId, quantity }),
      remove: (lineId) => submit({ intent: "remove", lineId }),
      applyCoupon: (code) => submit({ intent: "coupon", code }),
    }),
    [submit],
  );
  const cfg = shopConfig;
  const shop = useMemo(
    () => ({ name: cfg.name, tagline: cfg.tagline, announcement: cfg.announcement, contactEmail: cfg.contactEmail, contactPhone: cfg.contactPhone }),
    [cfg],
  );
  if (!data) return <>{children}</>;
  return (
    <StorefrontProvider
      locale={cfg.locale}
      currency={cfg.currency}
      messages={preset.messages}
      productUsps={preset.productUsps}
      capabilities={data.capabilities}
      shop={shop}
      categories={data.categories}
      cart={data.cart}
      cartBusy={fetcher.state !== "idle"}
      cartActions={cartActions}
      cartDrawerOpen={drawerOpen}
      setCartDrawerOpen={setDrawerOpen}
      Link={RouterLink}
      urls={urls}
      overrides={overrides}
    >
      {children}
    </StorefrontProvider>
  );
}

export default function App() {
  return (
    <Providers>
      <ShopLayout header={{ variant: preset.headerVariant, links: preset.headerLinks }}>
        <Outlet />
      </ShopLayout>
    </Providers>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const is404 = isRouteErrorResponse(error) && error.status === 404;
  // Root loader failed (e.g. Saleor unreachable): no provider data, so the shop layout can't render. Plain fallback.
  if (!useRouteLoaderData<typeof loader>("root")) {
    return (
      <main style={{ padding: "4rem 1rem", textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
        <p>{shopConfig.announcement}</p>
        <h1>{shopConfig.name} is temporarily unavailable</h1>
        <p>Please try again in a minute.</p>
      </main>
    );
  }
  return (
    <Providers>
      <ShopLayout>
        {is404 ? <NotFoundPage /> : <div style={{ padding: "4rem 1rem", textAlign: "center" }}><h1>{t("common.error")}</h1><p>{t("common.errorRetry")}</p></div>}
      </ShopLayout>
    </Providers>
  );
}
