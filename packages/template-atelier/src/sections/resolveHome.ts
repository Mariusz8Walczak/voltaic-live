import type { CommerceClient, Image } from "@ecomm/storefront-kit";
import { placeholderImage } from "@ecomm/storefront-kit/mock";
import type { HomeSectionConfig, ImageRef, ResolvedSection } from "./types.js";

export function resolveImage(ref: ImageRef): Image {
  if ("placeholder" in ref) {
    const p = ref.placeholder;
    return placeholderImage(p.label, p.hue, p.shape, p.width, p.height, p.vivid ?? false);
  }
  return ref;
}

/** Turns home.json into data for <HomePage>. Pure function of (config, client) - deterministic for a deterministic client. */
export async function resolveHome(sections: HomeSectionConfig[], client: CommerceClient): Promise<ResolvedSection[]> {
  const categories = await client.listCategories();
  return Promise.all(
    sections.map(async (s): Promise<ResolvedSection> => {
      switch (s.type) {
        case "hero":
        case "story":
          return { ...s, image: resolveImage(s.image) };
        case "category-tiles":
          return { ...s, resolved: s.categories.map((slug) => categories.find((c) => c.slug === slug)).filter((c) => c !== undefined) };
        case "product-carousel": {
          const limit = s.limit ?? 8;
          const products = s.source.ids
            ? await client.getProductsByIds(s.source.ids)
            : (await client.listProducts({ ...(s.source.category ? { category: s.source.category } : {}), sort: s.source.sort ?? "featured", pageSize: limit })).items;
          return { ...s, products: products.slice(0, limit) };
        }
        case "lookbook":
          return { ...s, image: resolveImage(s.image), products: await client.getProductsByIds(s.hotspots.map((h) => h.productId)) };
        case "blog-posts":
          return { ...s, posts: await client.listPosts(s.limit ?? 3) };
        default:
          return s;
      }
    }),
  );
}
