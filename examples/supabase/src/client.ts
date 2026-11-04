import { createClient } from "@supabase/supabase-js";

const url: unknown = import.meta.env.VITE_SUPABASE_URL;
const key: unknown = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const client =
  typeof url === "string" && typeof key === "string" && url && key ? createClient(url, key) : null;
