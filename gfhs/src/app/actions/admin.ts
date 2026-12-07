"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { releasePayment } from "@/lib/payments";
import { requireSession, withError } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const s = await requireSession("/admin");
  if (s.profile.role !== "admin") redirect("/");
  return s;
}

export async function setVerification(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id"));
  const status = form.get("decision") === "verified" ? "verified" : "rejected";
  await createAdminClient().from("provider_profiles").update({ verification_status: status }).eq("id", id);
  revalidatePath("/admin");
}

export async function retryPayout(form: FormData) {
  await requireAdmin();
  try {
    await releasePayment(String(form.get("payment_id")));
  } catch (e) {
    redirect(withError("/admin", e instanceof Error ? e.message : "Échec du versement."));
  }
  revalidatePath("/admin");
}
