"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { backend, type AppUser } from "./backend";

type Ctx = { user: AppUser | null; loading: boolean };
const AuthContext = createContext<Ctx>({ user: null, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Ctx>({ user: null, loading: true });

  useEffect(() => {
    let alive = true;
    backend.getUser().then((user) => alive && setState({ user, loading: false }));
    const off = backend.onAuthChange((user) => setState({ user, loading: false }));
    return () => {
      alive = false;
      off();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/** Sends signed-out visitors to /login and brings them back afterwards. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (!user) return <div className="mx-auto mt-10 h-40 max-w-3xl animate-pulse rounded-2xl bg-cream-dark" />;
  return <>{children}</>;
}
