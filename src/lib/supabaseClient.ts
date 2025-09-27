import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Read Vite env vars (set these in .env or .env.local)
const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anon) {
  throw new Error(
    "Missing Supabase env vars. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env/.env.local"
  );
}

export const supabase = createClient<Database>(url as string, anon as string);

// Optional helper type (RPC names derived from your generated schema)
export type RpcName = keyof Database["public"]["Functions"];

export default supabase;
