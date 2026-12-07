"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CITIES, commissionRate } from "@/lib/constants";
import { createCheckout } from "@/lib/fedapay";
import { releasePayment } from "@/lib/payments";
import { requireSession, withError } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";

const NewRequest = z.object({
  category: z.string().min(1, "Choisissez un métier."),
  title: z.string().trim().min(5, "Le titre doit faire au moins 5 caractères.").max(120),
  description: z.string().trim().max(3000).default(""),
  city: z.enum(CITIES, { error: "Choisissez une ville." }),
  quartier: z.string().trim().max(80).default(""),
  desired_date: z.string().optional(),
  budget: z.string().optional(),
});

export async function createRequest(form: FormData) {
  const { supabase, user } = await requireSession("/demandes/nouvelle");
  const parsed = NewRequest.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(withError("/demandes/nouvelle", parsed.error.issues[0].message));
  const d = parsed.data;
  const budget = d.budget ? Math.max(0, Math.round(Number(d.budget))) : null;
  const { data, error } = await supabase
    .from("requests")
    .insert({
      client_id: user.id,
      category: d.category,
      title: d.title,
      description: d.description,
      city: d.city,
      quartier: d.quartier,
      desired_date: d.desired_date || null,
      budget: Number.isFinite(budget) ? budget : null,
    })
    .select("id")
    .single();
  if (error || !data) redirect(withError("/demandes/nouvelle", "Impossible de publier la demande."));
  redirect(`/demandes/${data.id}?ok=${encodeURIComponent("Demande publiée. Les prestataires de votre ville peuvent maintenant vous envoyer un devis.")}`);
}

export async function cancelRequest(form: FormData) {
  const id = String(form.get("id"));
  const { supabase } = await requireSession(`/demandes/${id}`);
  await supabase.from("requests").update({ status: "cancelled" }).eq("id", id).eq("status", "open");
  revalidatePath(`/demandes/${id}`);
}

export async function sendQuote(form: FormData) {
  const requestId = String(form.get("request_id"));
  const back = `/demandes/${requestId}`;
  const { supabase, user } = await requireSession(back);
  const amount = Math.round(Number(form.get("amount")));
  if (!Number.isFinite(amount) || amount < 500) redirect(withError(back, "Le montant minimum d'un devis est de 500 FCFA."));
  const { error } = await supabase.from("quotes").insert({
    request_id: requestId,
    provider_id: user.id,
    amount,
    message: String(form.get("message") ?? "").slice(0, 2000),
    availability: String(form.get("availability") ?? "").slice(0, 120),
  });
  if (error) redirect(withError(back, error.code === "23505" ? "Vous avez déjà envoyé un devis pour cette demande." : "Envoi impossible : la demande n'est plus ouverte ou ne correspond pas à votre métier et votre ville."));
  redirect(`${back}?ok=${encodeURIComponent("Devis envoyé au client.")}`);
}

/** Le client accepte un devis : on crée le paiement et on l'envoie vers la page de paiement FedaPay. */
export async function acceptQuote(form: FormData) {
  const quoteId = String(form.get("quote_id"));
  const { supabase, user, profile } = await requireSession("/espace");
  // Lecture via la RLS : ne renvoie le devis que si la demande appartient au client.
  const { data: q } = await supabase
    .from("quotes")
    .select("id, amount, status, provider_id, request_id, requests!inner(id, title, status, client_id)")
    .eq("id", quoteId)
    .maybeSingle();
  const req = q?.requests as unknown as { id: string; title: string; status: string; client_id: string } | undefined;
  if (!q || !req || req.client_id !== user.id) redirect(withError("/espace", "Devis introuvable."));
  const back = `/demandes/${req.id}`;
  if (req.status !== "open" || q.status !== "pending") redirect(withError(back, "Cette demande a déjà un prestataire."));

  const db = createAdminClient();
  const { data: pay, error } = await db
    .from("payments")
    .insert({
      request_id: req.id,
      quote_id: q.id,
      client_id: user.id,
      provider_id: q.provider_id,
      amount: q.amount,
      commission: Math.round(q.amount * commissionRate()),
    })
    .select("id")
    .single();
  if (error || !pay) redirect(withError(back, "Impossible de préparer le paiement."));

  let url: string;
  try {
    const checkout = await createCheckout({
      paymentId: pay.id,
      amount: q.amount,
      description: `GFHS · ${req.title}`,
      customer: { name: profile.full_name, email: user.email ?? "", phone: profile.phone },
    });
    await db.from("payments").update({ fedapay_transaction_id: checkout.transactionId }).eq("id", pay.id);
    url = checkout.url;
  } catch {
    await db.from("payments").update({ status: "failed" }).eq("id", pay.id);
    redirect(withError(back, "Le service de paiement est momentanément indisponible. Réessayez dans quelques minutes."));
  }
  redirect(url);
}

export async function confirmCompletion(form: FormData) {
  const requestId = String(form.get("request_id"));
  const back = `/demandes/${requestId}`;
  const { supabase, user } = await requireSession(back);
  const { data: pay } = await supabase
    .from("payments")
    .select("id, status, client_id")
    .eq("request_id", requestId)
    .eq("status", "held")
    .maybeSingle();
  if (!pay || pay.client_id !== user.id) redirect(withError(back, "Aucun paiement en séquestre pour cette demande."));
  try {
    await releasePayment(pay.id);
  } catch (e) {
    redirect(withError(back, e instanceof Error ? e.message : "Erreur lors du versement."));
  }
  redirect(`${back}?ok=${encodeURIComponent("Merci ! Le prestataire a été payé. Laissez-lui un avis.")}`);
}

export async function leaveReview(form: FormData) {
  const requestId = String(form.get("request_id"));
  const back = `/demandes/${requestId}`;
  const { supabase, user, profile } = await requireSession(back);
  const rating = Number(form.get("rating"));
  if (!(rating >= 1 && rating <= 5)) redirect(withError(back, "Choisissez une note de 1 à 5."));
  const first = profile.full_name.split(/\s+/);
  const { error } = await supabase.from("reviews").insert({
    request_id: requestId,
    client_id: user.id,
    provider_id: String(form.get("provider_id")),
    author_name: `${first[0]}${first[1] ? " " + first[1][0] + "." : ""}`,
    rating,
    comment: String(form.get("comment") ?? "").slice(0, 1500),
  });
  if (error) redirect(withError(back, "Avis impossible : vous avez peut-être déjà noté cette prestation."));
  redirect(`${back}?ok=${encodeURIComponent("Merci pour votre avis.")}`);
}
