import { data } from "react-router";
import { ContentPage } from "@ecomm/template-atelier";
import type { Route } from "./+types/page";
import { commerce } from "../lib/commerce.server";
import { shopConfig } from "../lib/shop.config";

export async function loader({ params }: Route.LoaderArgs) {
  const page = await commerce.getPage(params.slug);
  if (!page) throw data(null, { status: 404 });
  return { page };
}

export function meta({ data: d }: Route.MetaArgs) {
  return d ? [{ title: `${d.page.title} — ${shopConfig.name}` }] : [];
}

export default function PageRoute({ loaderData }: Route.ComponentProps) {
  return <ContentPage page={loaderData.page} />;
}
