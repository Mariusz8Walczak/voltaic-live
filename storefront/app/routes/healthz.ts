import { commerce } from "../lib/commerce.server";

/** Container health check: the server renders and Saleor answers (does not depend on seeded content). */
export async function loader() {
  try {
    await commerce.listCategories();
    return new Response("ok", { headers: { "content-type": "text/plain", "cache-control": "no-store" } });
  } catch (e) {
    return new Response(`saleor unreachable: ${e instanceof Error ? e.message : String(e)}`, { status: 503, headers: { "content-type": "text/plain" } });
  }
}
