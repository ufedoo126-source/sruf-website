import type { Product } from "./types";

// Makes sure optional fields are never missing, whatever the database sends back.
export function normalizeProduct(p: Product): Product {
  const sale =
    p.sale_price_ngn === null || p.sale_price_ngn === undefined ? null : Number(p.sale_price_ngn);
  return {
    ...p,
    price_ngn: Number(p.price_ngn),
    sale_price_ngn: sale,
    image_urls: p.image_urls ?? [],
    sizes: p.sizes ?? [],
    colors: p.colors ?? [],
    details: p.details ?? [],
  };
}

// The photo to show for a product, optionally for a chosen colour.
export function coverImage(p: Product, colorName?: string | null): string | null {
  if (colorName) {
    const c = p.colors.find((x) => x.name === colorName);
    if (c && c.images[0]) return c.images[0];
  }
  return p.image_urls[0] ?? p.colors[0]?.images[0] ?? null;
}

// A product is treated as sold out when its Tag says so.
export function isSoldOut(p: Product): boolean {
  return (p.tag ?? "").toLowerCase().includes("sold out");
}

// The price a customer actually pays: the sale price when one is set and lower, otherwise the normal price.
export function effectivePrice(p: Product): number {
  const sale = p.sale_price_ngn;
  return sale !== null && sale !== undefined && sale > 0 && sale < p.price_ngn ? sale : p.price_ngn;
}

export function isOnSale(p: Product): boolean {
  return effectivePrice(p) < p.price_ngn;
}

export function discountPercent(p: Product): number {
  return Math.round((1 - effectivePrice(p) / p.price_ngn) * 100);
}