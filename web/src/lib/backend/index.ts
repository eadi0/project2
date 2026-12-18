import { demoBackend } from "./demo";
import { liveBackend } from "./live";
import type { Backend } from "./types";

export * from "./types";

/** Live when Supabase keys are set, otherwise demo mode. */
export const backend: Backend = process.env.NEXT_PUBLIC_SUPABASE_URL ? liveBackend : demoBackend;
