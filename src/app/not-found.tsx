import Link from "next/link";
import { NotFoundView } from "@/features/corporate/NotFoundView";

export default function RootNotFound() {
  return (
    <div className="site-shell">
      <header className="header is-solid"><div className="container"><Link href="/" className="brand" aria-label="Eisen Energy ana sayfa"><img className="brand-mark" src="/brand/eisen-mark.webp" alt="" width={53} height={30} /><img className="brand-word" src="/brand/eisen-wordmark.webp" alt="Eisen Energy" width={94} height={30} /></Link></div></header>
      <main className="site-main"><NotFoundView /></main>
    </div>
  );
}
