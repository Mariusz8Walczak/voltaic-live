export { StorefrontProvider, useStorefront, overridable, defaultUrls } from "./context/StorefrontContext.js";
export type { StorefrontValue, StorefrontProviderProps, CartActions, ShopIdentity, Urls, LinkComponent, ProductUsp } from "./context/StorefrontContext.js";
export { pathTables, pathTableFor, fillPath, urlsFor, type PathTable, type RoutePatterns, type PageSlugs } from "./routing/paths.js";
export { createTranslator, type MessageKey, type Messages, type Translate } from "./i18n/index.js";

export { Header, MobileBottomNav, type HeaderVariant, type HeaderProps } from "./components/Header.js";
export { Footer } from "./components/Footer.js";
export { CartDrawer, CartLines, FreeShippingBar, QuantityInput } from "./components/CartDrawer.js";
export { ConsentBanner, type ConsentState } from "./components/ConsentBanner.js";
export { ProductCard, ProductGrid, type ProductCardVariant } from "./components/ProductCard.js";
export { Price } from "./components/Price.js";
export { Breadcrumbs, breadcrumbJsonLd, type Crumb } from "./components/Breadcrumbs.js";
export { ProductGallery, ProductInfo, ProductTabs, productJsonLd } from "./components/ProductDetail.js";
export { toggleFilter, type Filters, type ListingState, type HrefFor } from "./components/Listing.js";

export { HomeSections } from "./sections/Sections.js";
export { resolveHome, resolveImage } from "./sections/resolveHome.js";
export type { HomeSectionConfig, ResolvedSection, ImageRef } from "./sections/types.js";

export { Layout, HomePage, CategoryPage, ProductDetailPage, CartPage, CheckoutPage, ThankYouPage, ContentPage, NotFoundPage } from "./pages/Pages.js";
export type { CategoryPageProps, CheckoutPageProps } from "./pages/Pages.js";

export { presets, getPreset, type PresetDefinition } from "./presets/index.js";
