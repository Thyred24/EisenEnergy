import { createContext, useContext } from "react";

export interface RouterState { path: string; search: string; navigate: (href: string, replace?: boolean) => void; refresh: () => void }
export const RouterCtx = createContext<RouterState>({ path: "/", search: "", navigate: () => undefined, refresh: () => undefined });
export const useRouterState = () => useContext(RouterCtx);
