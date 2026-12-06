import { NotFoundView } from "@/features/corporate/NotFoundView";
import { BrandLink } from "@/components/Brand";

export default function RootNotFound() {
  return (
    <div className="site-shell">
      <header className="header is-solid"><div className="container"><BrandLink /></div></header>
      <main className="site-main"><NotFoundView /></main>
    </div>
  );
}
