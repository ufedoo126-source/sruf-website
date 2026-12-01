import { formatPrice } from "@/lib/format";
import { effectivePrice, isOnSale } from "@/lib/product";
import type { Currency, Product } from "@/lib/types";

export default function Price({ product, currency }: { product: Product; currency: Currency }) {
  if (!isOnSale(product)) return <>{formatPrice(product.price_ngn, currency)}</>;

  return (
    <>
      <span className="text-muted line-through">{formatPrice(product.price_ngn, currency)}</span>{" "}
      <span className="font-bold" style={{ color: "var(--text)" }}>
        {formatPrice(effectivePrice(product), currency)}
      </span>
    </>
  );
}