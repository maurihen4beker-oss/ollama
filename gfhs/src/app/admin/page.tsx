import { redirect } from "next/navigation";
import { Flash } from "@/components/Flash";
import { fcfa, PAYMENT_STATUS } from "@/lib/constants";
import { requireSession } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";
import { retryPayout, setVerification } from "../actions/admin";

export const metadata = { title: "Administration" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { profile } = await requireSession("/admin");
  if (profile.role !== "admin") redirect("/");
  const db = createAdminClient();
  const [{ data: pending }, { data: blocked }, { data: recent }, providers, requests] = await Promise.all([
    db.from("provider_profiles").select("id, display_name, category, city, created_at, provider_private(id_document_path)").eq("verification_status", "pending").order("created_at"),
    db.from("payments").select("id, amount, payout_error, request_id").eq("status", "held").not("payout_error", "is", null),
    db.from("payments").select("id, amount, commission, status, created_at").order("created_at", { ascending: false }).limit(20),
    db.from("provider_profiles").select("id", { count: "exact", head: true }),
    db.from("requests").select("id", { count: "exact", head: true }),
  ]);
  // Liens temporaires (10 min) vers les pièces d'identité : jamais d'URL publique.
  const docs = await Promise.all((pending ?? []).map(async (p) => {
    const priv = p.provider_private as unknown as { id_document_path: string | null } | null;
    if (!priv?.id_document_path) return null;
    const { data } = await db.storage.from("id-documents").createSignedUrl(priv.id_document_path, 600);
    return data?.signedUrl ?? null;
  }));
  const revenue = (recent ?? []).filter((p) => p.status === "released").reduce((s, p) => s + p.commission, 0);
  return (
    <section className="wrap section">
      <h1>Administration</h1>
      <Flash error={sp.erreur} />
      <p className="row" style={{ justifyContent: "flex-start" }}>
        <span className="tag">{providers.count ?? 0} prestataires</span>
        <span className="tag">{requests.count ?? 0} demandes</span>
        <span className="tag y">Commissions (20 derniers paiements) : {fcfa(revenue)}</span>
      </p>

      <h2 style={{ marginTop: 20 }}>Vérifications d&apos;identité en attente</h2>
      {pending?.length ? (
        <div className="scroll"><table>
          <thead><tr><th>Prestataire</th><th>Métier, ville</th><th>Pièce</th><th>Décision</th></tr></thead>
          <tbody>{pending.map((p, i) => (
            <tr key={p.id}>
              <td>{p.display_name}</td><td>{p.category}, {p.city}</td>
              <td>{docs[i] ? <a href={docs[i]!} target="_blank" rel="noreferrer">Ouvrir (lien 10 min)</a> : "Aucune"}</td>
              <td className="row" style={{ justifyContent: "flex-start" }}>
                <form action={setVerification}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="decision" value="verified" /><button className="btn sm" type="submit">Valider</button></form>
                <form action={setVerification}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="decision" value="rejected" /><button className="btn danger sm" type="submit">Refuser</button></form>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <div className="empty">Aucune vérification en attente.</div>}

      <h2 style={{ marginTop: 28 }}>Versements bloqués</h2>
      {blocked?.length ? (
        <div className="scroll"><table>
          <thead><tr><th>Paiement</th><th>Montant</th><th>Erreur</th><th /></tr></thead>
          <tbody>{blocked.map((p) => (
            <tr key={p.id}><td><a href={`/demandes/${p.request_id}`}>{p.id.slice(0, 8)}</a></td><td className="price">{fcfa(p.amount)}</td><td>{p.payout_error}</td>
              <td><form action={retryPayout}><input type="hidden" name="payment_id" value={p.id} /><button className="btn sm" type="submit">Relancer</button></form></td></tr>
          ))}</tbody>
        </table></div>
      ) : <div className="empty">Aucun versement bloqué.</div>}

      <h2 style={{ marginTop: 28 }}>Derniers paiements</h2>
      <div className="scroll"><table>
        <thead><tr><th>Date</th><th>Montant</th><th>Commission</th><th>Statut</th></tr></thead>
        <tbody>{(recent ?? []).map((p) => (
          <tr key={p.id}><td>{new Date(p.created_at).toLocaleString("fr-FR")}</td><td className="price">{fcfa(p.amount)}</td><td className="price">{fcfa(p.commission)}</td><td>{PAYMENT_STATUS[p.status]}</td></tr>
        ))}</tbody>
      </table></div>
    </section>
  );
}
