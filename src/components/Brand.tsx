"use client";
import { Link, useI18n } from "@/i18n/client";

/** Sağlanan logo dosyalarından üretilen şeffaf varlıklar (koyu zemin için) */
export function BrandLink({ onClick }: { onClick?: () => void }) {
  const { m } = useI18n();
  return (
    <Link href="/" className="brand" aria-label={m.common.brandHome} onClick={onClick}>
      <img className="brand-mark" src="/brand/eisen-mark.webp" alt="" width={53} height={30} />
      <img className="brand-word" src="/brand/eisen-wordmark.webp" alt="Eisen Energy" width={94} height={30} />
    </Link>
  );
}
