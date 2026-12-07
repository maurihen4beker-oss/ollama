import "server-only";
import { createAdminClient } from "./supabase/server";
import { getTransaction, sendPayout } from "./fedapay";
import type { PayoutMethod } from "./constants";

/**
 * Vérifie auprès de FedaPay qu'une transaction est payée, puis passe le paiement en séquestre.
 * Idempotent : peut être appelé par le webhook et par la page de retour.
 */
export async function confirmPaid(paymentId: string) {
  const db = createAdminClient();
  const { data: pay } = await db.from("payments").select("*").eq("id", paymentId).maybeSingle();
  if (!pay || pay.status !== "pending" || !pay.fedapay_transaction_id) return pay?.status ?? null;

  const t = await getTransaction(pay.fedapay_transaction_id);
  if (!t.paid) {
    if (["declined", "canceled", "expired"].includes(t.status)) {
      await db.from("payments").update({ status: "failed" }).eq("id", paymentId).eq("status", "pending");
      return "failed";
    }
    return "pending";
  }

  // Mise à jour conditionnelle : un seul appel gagne si webhook et page de retour arrivent ensemble.
  const { data: updated } = await db
    .from("payments")
    .update({ status: "held", paid_at: new Date().toISOString() })
    .eq("id", paymentId)
    .eq("status", "pending")
    .select("id");
  if (!updated?.length) return "held";

  await db.from("quotes").update({ status: "accepted" }).eq("id", pay.quote_id);
  await db.from("quotes").update({ status: "rejected" }).eq("request_id", pay.request_id).neq("id", pay.quote_id).eq("status", "pending");
  await db.from("requests").update({ status: "assigned" }).eq("id", pay.request_id).eq("status", "open");
  // Les autres paiements en attente pour cette demande sont abandonnés.
  await db.from("payments").update({ status: "failed" }).eq("request_id", pay.request_id).eq("status", "pending");
  return "held";
}

/** Le client valide le travail : on verse au prestataire le montant moins la commission. */
export async function releasePayment(paymentId: string) {
  const db = createAdminClient();
  const { data: pay } = await db.from("payments").select("*").eq("id", paymentId).maybeSingle();
  if (!pay || pay.status !== "held") throw new Error("Ce paiement ne peut pas être versé.");

  const [{ data: priv }, { data: prov }, { data: user }] = await Promise.all([
    db.from("provider_private").select("payout_method, payout_phone").eq("id", pay.provider_id).maybeSingle(),
    db.from("profiles").select("full_name, phone").eq("id", pay.provider_id).maybeSingle(),
    db.auth.admin.getUserById(pay.provider_id),
  ]);
  const phone = priv?.payout_phone || prov?.phone;
  if (!phone) throw new Error("Le prestataire n'a pas renseigné de numéro de versement.");

  // Verrou : on passe en « released » avant l'appel, et on revient en arrière en cas d'échec.
  const { data: locked } = await db
    .from("payments")
    .update({ status: "released", released_at: new Date().toISOString(), payout_error: null })
    .eq("id", paymentId)
    .eq("status", "held")
    .select("id");
  if (!locked?.length) return;

  try {
    const { payoutId } = await sendPayout({
      amount: pay.amount - pay.commission,
      method: (priv?.payout_method ?? "mtn") as PayoutMethod,
      phone,
      name: prov?.full_name ?? "Prestataire GFHS",
      email: user.user?.email ?? "contact@gfhs.bj",
    });
    await db.from("payments").update({ fedapay_payout_id: payoutId }).eq("id", paymentId);
  } catch (e) {
    await db
      .from("payments")
      .update({ status: "held", released_at: null, payout_error: e instanceof Error ? e.message : "Erreur FedaPay" })
      .eq("id", paymentId);
    throw new Error("Le versement au prestataire a échoué. L'équipe GFHS a été prévenue et le relancera.");
  }
  await db.from("requests").update({ status: "completed" }).eq("id", pay.request_id);
}
