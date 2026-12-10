import type { Config } from "@react-router/dev/config";

// Behind Caddy the Node server sees http://shop.<domain> while browsers send `Origin: https://shop.<domain>`; React
// Router's action CSRF check compares the two. Allow exactly the public shop host (baked in at build time).
const publicOrigin = process.env.VITE_SHOP_ORIGIN;

export default {
  ssr: true,
  allowedActionOrigins: publicOrigin ? [new URL(publicOrigin).host] : [],
} satisfies Config;
