import { supabase } from "@/lib/supabase";

export type Banner = { enabled: boolean; text: string };

// Reads the top-of-site banner. Used by the pages on the server.
export async function getBanner(): Promise<Banner> {
  const { data } = await supabase
    .from("site_settings")
    .select("banner_enabled, banner_text")
    .eq("id", 1)
    .maybeSingle();

  const text = (data?.banner_text ?? "").trim();
  return { enabled: !!data?.banner_enabled && text !== "", text };
}