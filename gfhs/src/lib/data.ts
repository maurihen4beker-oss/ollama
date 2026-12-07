import "server-only";
import { createClient } from "./supabase/server";

export type Category = { slug: string; name: string; icon: string };
export type Provider = {
  id: string;
  display_name: string;
  category: string;
  city: string;
  zones: string;
  price_from: number;
  experience_years: number;
  bio: string;
  available: boolean;
  verification_status: string;
  rating_avg: number;
  rating_count: number;
};

export async function getCategories() {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("slug, name, icon").order("sort");
  return (data ?? []) as Category[];
}

export const PROVIDER_COLS =
  "id, display_name, category, city, zones, price_from, experience_years, bio, available, verification_status, rating_avg, rating_count";
