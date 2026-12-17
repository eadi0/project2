import { createContext, useContext, useEffect, useState } from "react";
import type { AppUser } from "@/lib/backend/types";
import { backend } from "./backend";

type Ctx = { user: AppUser | null; loading: boolean };
const AuthContext = createContext<Ctx>({ user: null, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Ctx>({ user: null, loading: true });
  useEffect(() => {
    let live = true;
    backend.getUser().then((user) => live && setState({ user, loading: false }));
    const off = backend.onAuthChange((user) => setState({ user, loading: false }));
    return () => {
      live = false;
      off();
    };
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

