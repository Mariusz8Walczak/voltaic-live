import { data } from "react-router";
import { CategoryPage, getPreset } from "@ecomm/template-atelier";
import type { Route } from "./+types/category";
import { commerce } from "../lib/commerce.server";
import { makeHrefFor, parseListing } from "../lib/listing";
import { t } from "../lib/i18n";
import { shopConfig } from "../lib/shop.config";

export async function loader({ request, params }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const state = parseListing(url);
  const slug = (params as { slug?: string }).slug;
  const category = slug ? await commerce.getCategory(slug) : null;
  if (slug && !category) throw data(null, { status: 404 });
  const query = { ...(slug ? { category: slug } : {}), ...(state.q ? { search: state.q } : {}), filters: state.filters, sort: state.sort, page: state.page, pageSize: 12 };
  const [page, facets] = await Promise.all([commerce.listProducts(query), commerce.getFacets(query)]);
  const title = category ? category.name : state.q ? t("listing.searchResults", { q: state.q }) : t("listing.allProducts");
  return { category, page, facets, state, pathname: url.pathname, title };
}

export function meta({ data: d }: Route.MetaArgs) {
  if (!d) return [];
  const canonical = `${shopConfig.origin}${d.pathname}`;
  return [
    { title: `${d.title} — ${shopConfig.name}` },
    ...(d.category?.description ? [{ name: "description", content: d.category.description }] : []),
    { tagName: "link", rel: "canonical", href: canonical },
    ...(Object.keys(d.state.filters).length > 0 ? [{ name: "robots", content: "noindex,follow" }] : []),
  ];
}

export default function Category({ loaderData }: Route.ComponentProps) {
  const { category, page, facets, state, pathname, title } = loaderData;
  const preset = getPreset(shopConfig.preset);
  return (
    <CategoryPage
      category={category}
      title={title}
      page={page}
      facets={facets}
      state={state}
      hrefFor={makeHrefFor(pathname, state)}
      cardVariant={preset.listingCardVariant}
    />
  );
}
