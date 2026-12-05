import type { ReactNode, MouseEvent } from "react";
import { useRouterState } from "./router";

export default function Link({ href, children, onClick, target, ...rest }: { href: string; children?: ReactNode; onClick?: (e: MouseEvent<HTMLAnchorElement>) => void; target?: string; [k: string]: unknown }) {
  const { navigate } = useRouterState();
  const isInternal = href.startsWith("/") && !href.startsWith("/api/");
  return (
    <a
      {...rest}
      href={isInternal ? `#${href}` : href}
      target={isInternal ? undefined : target}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || !isInternal || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
}
