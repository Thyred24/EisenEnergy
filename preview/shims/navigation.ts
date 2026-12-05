import { useRouterState } from "./router";

export function usePathname() { return useRouterState().path; }
export function useRouter() {
  const r = useRouterState();
  return { push: (h: string) => r.navigate(h), replace: (h: string) => r.navigate(h, true), refresh: r.refresh, back: () => history.back() };
}
export function notFound(): never { throw new Error("notFound"); }
export function redirect(u: string): never { location.hash = u; throw new Error("redirect"); }
