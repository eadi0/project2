import { demoAdmin } from "./demo";
import { liveAdmin } from "./live";
import type { AdminBackend } from "./types";

export * from "./types";

/** Live when Supabase keys are set, otherwise demo mode (admin phone 9000000000). */
export const adminBackend: AdminBackend = process.env.NEXT_PUBLIC_SUPABASE_URL ? liveAdmin : demoAdmin;
