import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [reactRouter()],
  ssr: { noExternal: ["@ecomm/storefront-kit", "@ecomm/template-atelier", "@voltaic/commerce-client-saleor"] },
});
