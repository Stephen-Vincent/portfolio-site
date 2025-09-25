import { supabase } from "../../lib/supabaseClient";
import type { Database } from "../../lib/database.types";

export type Project = Database["public"]["Tables"]["projects"]["Row"];

export async function getPublishedProjects() {
  const { data, error } = await supabase
    .from("projects")
    .select("id,title,slug,summary,cover_image_url,project_url,created_at")
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data as Project[];
}

export async function getProjectBySlug(slug: string) {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) throw error;
  return data as Project;
}
