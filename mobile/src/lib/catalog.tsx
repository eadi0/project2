import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import seedKits from "@/data/kits.json";
import seedPlans from "@/data/plans.json";
import { KIT_COLUMNS, PLAN_COLUMNS, toKits, toPlans } from "@/lib/catalog-map";
import { sb } from "@/lib/backend/live";
import type { Kit, Plan } from "@/lib/types";
import { IS_LIVE } from "./config";

type Ctx = {
  kits: Kit[];
  plans: Plan[];
  /** true while showing the bundled or last saved menu because the network failed */
  stale: boolean;
  refreshing: boolean;
  refresh: () => Promise<void>;
};

const CatalogContext = createContext<Ctx | null>(null);
const CACHE_KEY = "mk-catalog";

function saved(): { kits: Kit[]; plans: Plan[] } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * The menu. Demo: the bundled kits.json. Live: read from Supabase (same query as
 * the website), saved on the phone so the app opens instantly and works offline.
 */
/** the live catalog from Supabase, or null when offline */
async function fetchCatalog(): Promise<{ kits: Kit[]; plans: Plan[] } | null> {
  try {
    const [k, p] = await Promise.all([
      sb().from("products").select(KIT_COLUMNS).eq("is_active", true).order("sort_order"),
      sb().from("subscription_plans").select(PLAN_COLUMNS).eq("is_active", true).order("sort_order"),
    ]);
    if (k.error || p.error || !k.data || !p.data) return null;
    return { kits: toKits(k.data), plans: toPlans(p.data) };
  } catch {
    return null;
  }
}

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState(() =>
    IS_LIVE ? (saved() ?? { kits: seedKits as Kit[], plans: seedPlans as Plan[] }) : { kits: seedKits as Kit[], plans: seedPlans as Plan[] },
  );
  const [stale, setStale] = useState(IS_LIVE);
  const [refreshing, setRefreshing] = useState(false);

  const apply = useCallback((next: { kits: Kit[]; plans: Plan[] } | null) => {
    if (next) {
      setData(next);
      localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    }
    setStale(!next);
    setRefreshing(false);
  }, []);

  const refresh = useCallback(async () => {
    if (!IS_LIVE) return;
    setRefreshing(true);
    apply(await fetchCatalog());
  }, [apply]);

  useEffect(() => {
    if (IS_LIVE) fetchCatalog().then(apply);
  }, [apply]);

  const value = useMemo(() => ({ ...data, stale, refreshing, refresh }), [data, stale, refreshing, refresh]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used inside CatalogProvider");
  return ctx;
}

export function useKit(slug: string | undefined) {
  const { kits } = useCatalog();
  return kits.find((k) => k.slug === slug);
}
