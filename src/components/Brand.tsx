import Link from "next/link";

/** Sağlanan logo dosyalarından üretilen şeffaf varlıklar (koyu zemin için) */
export function BrandLink({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" className="brand" aria-label="Eisen Energy ana sayfa" onClick={onClick}>
      <img className="brand-mark" src="/brand/eisen-mark.webp" alt="" width={53} height={30} />
      <img className="brand-word" src="/brand/eisen-wordmark.webp" alt="Eisen Energy" width={94} height={30} />
    </Link>
  );
}
