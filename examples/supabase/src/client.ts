import { createClient } from "@supabase/supabase-js";

const url: unknown = import.meta.env.VITE_SUPABASE_URL;
const key: unknown = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** The Supabase client, or null when the project URL and publishable key are not set. */
export const client =
  typeof url === "string" && typeof key === "string" && url && key ? createClient(url, key) : null;
