import { data } from "react-router";
import type { Route } from "./+types/api.pickup-points";
import { commerce } from "../lib/commerce.server";

/** GET urls.pickupPointsApi (/api/paczkomaty, /api/pickup-points)?method=<shipping method id>&q=<city, postcode or code> - parcel lockers for checkout. */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const methodId = url.searchParams.get("method") ?? "";
  const text = (url.searchParams.get("q") ?? "").slice(0, 80);
  if (!methodId || !text.trim()) return data([], { headers: { "Cache-Control": "no-store" } });
  try {
    const points = await commerce.searchPickupPoints({ methodId, text });
    return data(points, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch {
    return data({ error: "pickup points unavailable" }, { status: 502 });
  }
}
