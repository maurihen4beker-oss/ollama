import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Droit d'accès et de portabilité : export JSON de toutes les données de l'utilisateur. */
export async function GET() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "non connecté" }, { status: 401 });
  const id = auth.user.id;
  const [profile, provider, priv, requests, quotes, payments, reviews] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("provider_profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("provider_private").select("payout_method, payout_phone, id_document_path, updated_at").eq("id", id).maybeSingle(),
    supabase.from("requests").select("*").eq("client_id", id),
    supabase.from("quotes").select("*").eq("provider_id", id),
    supabase.from("payments").select("*").or(`client_id.eq.${id},provider_id.eq.${id}`),
    supabase.from("reviews").select("*").or(`client_id.eq.${id},provider_id.eq.${id}`),
  ]);
  const body = {
    exporte_le: new Date().toISOString(),
    compte: { id, email: auth.user.email, cree_le: auth.user.created_at },
    profil: profile.data,
    profil_prestataire: provider.data,
    donnees_privees_prestataire: priv.data,
    demandes: requests.data,
    devis: quotes.data,
    paiements: payments.data,
    avis: reviews.data,
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="mes-donnees-gfhs.json"' },
  });
}
