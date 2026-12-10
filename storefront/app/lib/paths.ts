import { pathTableFor, urlsFor } from "@ecomm/template-atelier/paths";
import { shopConfig } from "./shop.config";

/**
 * URL paths in the shop language (shopConfig.locale) - one table for routes.ts, links (StorefrontProvider derives the same
 * table from the locale), redirects, canonicals and JSON-LD. Defined in @ecomm/template-atelier/paths.
 */
export const routePaths = pathTableFor(shopConfig.locale).routes;
export const urls = urlsFor(shopConfig.locale);
