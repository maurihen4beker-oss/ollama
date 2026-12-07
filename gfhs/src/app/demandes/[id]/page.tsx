import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/Flash";
import { initials } from "@/components/Icon";
import { fcfa, PAYMENT_STATUS, REQUEST_STATUS } from "@/lib/constants";
import { getCategories } from "@/lib/data";
import { requireSession } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";
import { acceptQuote, cancelRequest, confirmCompletion, leaveReview, sendQuote } from "../../actions/requests";

type Quote = {
  id: string; amount: number; message: string; availability: string; status: string; provider_id: string;
  provider_profiles: { display_name: string; rating_avg: number; rating_count: number; verification_status: string } | null;
};

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user, profile } = await requireSession(`/demandes/${id}`);
  const { data: r } = await supabase.from("requests").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const isClient = r.client_id === user.id;
  const [{ data: quotesData }, { data: payments }, { data: review }, cats] = await Promise.all([
    supabase.from("quotes").select("id, amount, message, availability, status, provider_id, provider_profiles(display_name, rating_avg, rating_count, verification_status)").eq("request_id", id).order("amount"),
    supabase.from("payments").select("id, status, amount, commission, payout_error").eq("request_id", id).in("status", ["held", "released", "refunded"]),
    supabase.from("reviews").select("id").eq("request_id", id).maybeSingle(),
    getCategories(),
  ]);
  const quotes = (quotesData ?? []) as unknown as Quote[];
  const payment = payments?.[0];
  const accepted = quotes.find((q) => q.status === "accepted");
  const myQuote = quotes.find((q) => q.provider_id === user.id);
  const isAssignedProvider = !!accepted && accepted.provider_id === user.id;

  // Les coordonnées ne sont partagées qu'entre le client et le prestataire retenu, après paiement.
  let contact: { full_name: string; phone: string } | null = null;
  if (payment && (isClient || isAssignedProvider) && accepted) {
    const other = isClient ? accepted.provider_id : r.client_id;
    const { data } = await createAdminClient().from("profiles").select("full_name, phone").eq("id", other).maybeSingle();
    contact = data;
  }

  return (
    <section className="wrap section">
      <p><Link href="/espace">← Mon espace</Link></p>
      <Flash error={sp.erreur} ok={sp.ok} />
      <div className="profile" style={{ marginTop: 12 }}>
        <div className="list">
          <div className="card">
            <div className="row"><h1 style={{ fontSize: 30, margin: 0 }}>{r.title}</h1><span className="tag y">{REQUEST_STATUS[r.status]}</span></div>
            <div className="note">{cats.find((c) => c.slug === r.category)?.name} · {r.city}{r.quartier ? `, ${r.quartier}` : ""}{r.desired_date ? ` · souhaité le ${new Date(r.desired_date + "T12:00:00").toLocaleDateString("fr-FR")}` : ""} · budget {r.budget ? fcfa(r.budget) : "non précisé"}</div>
            {r.description && <p style={{ whiteSpace: "pre-line", margin: 0 }}>{r.description}</p>}
            {isClient && r.status === "open" && (
              <form action={cancelRequest}><input type="hidden" name="id" value={r.id} /><button className="btn alt sm" type="submit">Annuler la demande</button></form>
            )}
          </div>

          {isClient && (
            <div className="item">
              <div className="hd"><h2>Devis reçus ({quotes.length})</h2>
                {r.status === "open" && <span className="note">Acceptez un devis pour payer. L&apos;argent reste en séquestre chez GFHS jusqu&apos;à ce que vous validiez le travail.</span>}</div>
              {quotes.length ? quotes.map((q) => (
                <div className="line" key={q.id}>
                  <div className="av">{initials(q.provider_profiles?.display_name ?? "?")}</div>
                  <div>
                    <Link href={`/prestataires/${q.provider_id}`}><b>{q.provider_profiles?.display_name}</b></Link>{" "}
                    {!!q.provider_profiles?.rating_count && <span className="star">★ {Number(q.provider_profiles.rating_avg).toFixed(1)}</span>}
                    {q.provider_profiles?.verification_status === "verified" && <span className="tag" style={{ marginLeft: 6 }}>Vérifié</span>}
                    <div className="note">{q.availability}{q.message ? ` · ${q.message}` : ""}</div>
                  </div>
                  <span className="price">{fcfa(q.amount)}</span>
                  {r.status === "open" && q.status === "pending" ? (
                    <form action={acceptQuote}><input type="hidden" name="quote_id" value={q.id} /><button className="btn" type="submit">Accepter et payer</button></form>
                  ) : <span className="tag">{q.status === "accepted" ? "Retenu" : "Non retenu"}</span>}
                </div>
              )) : <div className="line"><span /><span className="note">Aucun devis pour l&apos;instant. Les prestataires de votre ville ont accès à votre demande.</span></div>}
            </div>
          )}

          {!isClient && profile.role === "provider" && r.status === "open" && !myQuote && (
            <form className="card" action={sendQuote}>
              <h2>Envoyer un devis</h2>
              <input type="hidden" name="request_id" value={r.id} />
              <div className="two">
                <label>Montant total (FCFA)<input id="amount" name="amount" type="number" min={500} step={500} required /></label>
                <label>Disponibilité<input id="availability" name="availability" placeholder="ex. Demain matin" maxLength={120} /></label>
              </div>
              <label>Message au client<textarea id="message" name="message" maxLength={2000} placeholder="Ce qui est compris dans le prix, matériel fourni, durée…" /></label>
              <p className="note" style={{ margin: 0 }}>GFHS prélève une commission sur le montant à la fin de la prestation. Vous êtes payé sur votre compte Mobile Money dès que le client valide le travail.</p>
              <button className="btn" type="submit">Envoyer le devis</button>
            </form>
          )}
          {!isClient && myQuote && (
            <div className="card"><h2>Votre devis : {fcfa(myQuote.amount)}</h2><p className="note" style={{ margin: 0 }}>{myQuote.status === "accepted" ? "Le client a accepté et payé votre devis. Contactez-le pour organiser l'intervention." : myQuote.status === "rejected" ? "Le client a choisi un autre prestataire." : "En attente de la décision du client."}</p></div>
          )}
        </div>

        <aside className="card sticky">
          <h2>Paiement</h2>
          {payment ? (
            <>
              <div className="row"><span>Montant</span><b className="price">{fcfa(payment.amount)}</b></div>
              <span className="tag y">{PAYMENT_STATUS[payment.status]}</span>
              {isAssignedProvider && <p className="note" style={{ margin: 0 }}>Vous recevrez {fcfa(payment.amount - payment.commission)} (commission GFHS : {fcfa(payment.commission)}).</p>}
              {contact && <div className="ok"><b>{isClient ? "Votre prestataire" : "Votre client"} : {contact.full_name}</b><br />Téléphone : {contact.phone}</div>}
              {payment.payout_error && isClient && <p className="note">Le versement est en cours de traitement par l&apos;équipe GFHS.</p>}
              {isClient && payment.status === "held" && (
                <form action={confirmCompletion} className="list">
                  <input type="hidden" name="request_id" value={r.id} />
                  <p className="note" style={{ margin: 0 }}>Le travail est terminé et vous convient ? Validez pour payer le prestataire. Un problème ? Écrivez au support avant de valider.</p>
                  <button className="btn" type="submit">Valider le travail et payer</button>
                </form>
              )}
              {isClient && r.status === "completed" && accepted && !review && (
                <form action={leaveReview} className="list">
                  <input type="hidden" name="request_id" value={r.id} />
                  <input type="hidden" name="provider_id" value={accepted.provider_id} />
                  <label>Votre note<select id="rating" name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n}/5)</option>)}</select></label>
                  <label>Commentaire<textarea id="comment" name="comment" maxLength={1500} /></label>
                  <button className="btn" type="submit">Publier mon avis</button>
                </form>
              )}
            </>
          ) : (
            <p className="note" style={{ margin: 0 }}>Aucun paiement pour le moment. Moyens acceptés : MTN MoMo, Moov Money, Celtiis Cash et carte bancaire, via FedaPay.</p>
          )}
        </aside>
      </div>
    </section>
  );
}
