"use client";
import type { Pricing, StockStatus } from "@/content/products";
import { stockLabel } from "@/content/products";
import { useI18n } from "@/i18n/client";

export function PriceTag({ pricing, size }: { pricing: Pricing; size?: "lg" }) {
  const { m, price } = useI18n();
  if (pricing.mode === "quote") return <span className="price" style={size === "lg" ? { fontSize: "1.5rem" } : undefined}>{m.shop.quote}<small style={{ color: "var(--text-mute)" }}>{m.shop.quoteHint}</small></span>;
  return <span className="price">{price(pricing.amount)}<small>{m.shop.samplePrice}</small></span>;
}

export function StockTag({ stock }: { stock: StockStatus }) {
  const { locale } = useI18n();
  return <span className={`stock stock--${stock}`}><span className="dot" />{stockLabel(stock, locale)}</span>;
}
