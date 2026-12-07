"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { CITIES, normalizeBjPhone } from "@/lib/constants";
import { requireSession, withError } from "@/lib/session";

const back = "/prestataire/profil";
const Profile = z.object({
  display_name: z.string().trim().min(3, "Indiquez le nom affiché.").max(80),
  category: z.string().min(1, "Choisissez votre métier."),
  city: z.enum(CITIES, { error: "Choisissez une ville." }),
  zones: z.string().trim().max(200).default(""),
  price_from: z.coerce.number().int().min(0, "Tarif invalide."),
  experience_years: z.coerce.number().int().min(0).max(70).default(0),
  bio: z.string().trim().max(2000).default(""),
  payout_method: z.enum(["mtn", "moov", "celtiis"]),
  payout_phone: z.string(),
});

export async function saveProviderProfile(form: FormData) {
  const { supabase, user, profile } = await requireSession(back);
  const parsed = Profile.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(withError(back, parsed.error.issues[0].message));
  const d = parsed.data;
  const payoutPhone = normalizeBjPhone(d.payout_phone);
  if (!payoutPhone) redirect(withError(back, "Numéro Mobile Money invalide (ex. 01 97 00 00 00)."));

  if (profile.role === "client") {
    const { error } = await supabase.from("profiles").update({ role: "provider" }).eq("id", user.id);
    if (error) redirect(withError(back, "Impossible d'activer le profil prestataire."));
  }
  const pub = {
    id: user.id,
    display_name: d.display_name,
    category: d.category,
    city: d.city,
    zones: d.zones,
    price_from: d.price_from,
    experience_years: d.experience_years,
    bio: d.bio,
    available: form.get("available") === "on",
  };
  const { error: e1 } = await supabase.from("provider_profiles").upsert(pub);
  if (e1) redirect(withError(back, "Enregistrement impossible. Vérifiez les champs."));

  const priv: Record<string, unknown> = { id: user.id, payout_method: d.payout_method, payout_phone: payoutPhone, updated_at: new Date().toISOString() };

  const file = form.get("id_document");
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) redirect(withError(back, "La pièce d'identité doit faire moins de 5 Mo."));
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" }[file.type];
    if (!ext) redirect(withError(back, "Format accepté : JPG, PNG, WEBP ou PDF."));
    const path = `${user.id}/piece-${Date.now()}.${ext}`;
    const { error: up } = await supabase.storage.from("id-documents").upload(path, file, { contentType: file.type });
    if (up) redirect(withError(back, "Envoi de la pièce d'identité impossible."));
    priv.id_document_path = path;
    await supabase.from("provider_profiles").update({ verification_status: "pending" }).eq("id", user.id).in("verification_status", ["none", "rejected"]);
  }
  const { error: e2 } = await supabase.from("provider_private").upsert(priv);
  if (e2) redirect(withError(back, "Enregistrement des informations de paiement impossible."));
  redirect(`${back}?ok=${encodeURIComponent("Profil enregistré.")}`);
}
