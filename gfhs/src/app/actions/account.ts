"use server";

import { redirect } from "next/navigation";
import { requireSession, withError } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";

/** Droit à l'effacement : supprime le compte, le profil, les demandes et la pièce d'identité. */
export async function deleteAccount(form: FormData) {
  const { supabase, user } = await requireSession("/compte");
  if (form.get("confirm") !== "SUPPRIMER") redirect(withError("/compte", "Tapez SUPPRIMER pour confirmer."));
  const db = createAdminClient();
  const { data: open } = await db.from("payments").select("id").or(`client_id.eq.${user.id},provider_id.eq.${user.id}`).eq("status", "held");
  if (open?.length) redirect(withError("/compte", "Un paiement est en cours de séquestre. Terminez ou annulez la prestation avant de supprimer le compte."));
  const { data: files } = await db.storage.from("id-documents").list(user.id);
  if (files?.length) await db.storage.from("id-documents").remove(files.map((f) => `${user.id}/${f.name}`));
  // Les paiements sont conservés sans lien vers la personne (obligation comptable), les autres données sont supprimées en cascade.
  await db.auth.admin.deleteUser(user.id);
  await supabase.auth.signOut();
  redirect("/?ok=" + encodeURIComponent("Votre compte a été supprimé."));
}
