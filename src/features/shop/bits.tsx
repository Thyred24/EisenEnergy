import { stockLabels, type Pricing, type StockStatus } from "@/content/products";
import { formatPrice } from "@/lib/format";

export function PriceTag({ pricing, size }: { pricing: Pricing; size?: "lg" }) {
  if (pricing.mode === "quote") return <span className="price" style={size === "lg" ? { fontSize: "1.5rem" } : undefined}>Teklif ile<small style={{ color: "var(--text-mute)" }}>Projeye göre fiyatlandırılır</small></span>;
  return <span className="price">{formatPrice(pricing.amount)}<small>Örnek fiyat · KDV durumu netleşecek</small></span>;
}

export function StockTag({ stock }: { stock: StockStatus }) {
  return <span className={`stock stock--${stock}`}><span className="dot" />{stockLabels[stock]}</span>;
}
