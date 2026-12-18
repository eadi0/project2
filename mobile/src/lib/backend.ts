import { AppState } from "react-native";
import { demoBackend } from "@/lib/backend/demo";
import { configureLive, liveBackend, sb } from "@/lib/backend/live";
import type { Backend } from "@/lib/backend/types";
import { IS_LIVE, SITE_URL, SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

export { BackendError } from "@/lib/backend/types";

if (IS_LIVE) {
  configureLive({
    supabaseUrl: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY,
    apiBase: SITE_URL,
    upiEnabled: true,
    // the session lives in the localStorage that index.ts installs
    auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  // refresh the login token only while the app is open
  AppState.addEventListener("change", (state) => {
    if (state === "active") sb().auth.startAutoRefresh();
    else sb().auth.stopAutoRefresh();
  });
}

/** Same backend code as the website: Supabase + the site's /api routes, or demo mode. */
export const backend: Backend = IS_LIVE ? liveBackend : demoBackend;
