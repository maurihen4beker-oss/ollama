import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Profile = {
  id: string;
  role: "client" | "provider" | "admin";
  full_name: string;
  phone: string;
  city: string | null;
};

export async function getSession() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, phone, city")
    .eq("id", data.user.id)
    .single<Profile>();
  return { supabase, user: data.user, profile };
}

export async function requireSession(next = "/espace") {
  const s = await getSession();
  if (!s.user || !s.profile) redirect(`/connexion?suite=${encodeURIComponent(next)}`);
  return s as typeof s & { user: NonNullable<typeof s.user>; profile: Profile };
}

/** Message d'erreur passé dans l'URL après une action. */
export function withError(path: string, message: string) {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}erreur=${encodeURIComponent(message)}`;
}
