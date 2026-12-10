import { HomePage, resolveHome } from "@ecomm/template-atelier";
import { home } from "../lib/home";
import type { Route } from "./+types/home";
import { commerce } from "../lib/commerce.server";
import { urls } from "../lib/paths";
import { shopConfig } from "../lib/shop.config";

export function meta() {
  return [
    { title: shopConfig.name },
    { name: "description", content: shopConfig.tagline },
    { tagName: "link", rel: "canonical", href: `${shopConfig.origin}${urls.home}` },
  ];
}

export async function loader() {
  return { sections: await resolveHome(home, commerce) };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return <HomePage sections={loaderData.sections} />;
}
