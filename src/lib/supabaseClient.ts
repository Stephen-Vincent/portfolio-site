import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types"; // 👈 the types you just generated

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

// Now your client is typed with your DB
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
