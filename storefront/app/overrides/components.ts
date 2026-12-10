import type { ComponentType } from "react";

/**
 * USER-OWNED in a generated shop (never regenerated).
 * Map a template component name to your own implementation, e.g.:
 *   import { MyHeader } from "./MyHeader";
 *   export const overrides = { Header: MyHeader };
 */
export const overrides: Partial<Record<string, ComponentType<any>>> = {};
