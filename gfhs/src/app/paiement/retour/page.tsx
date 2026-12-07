import Link from "next/link";
import { confirmPaid } from "@/lib/payments";
import { requireSession } from "@/lib/session";

export const metadata = { title: "Paiement" };

/** Page de retour après le paiement FedaPay. Le statut est revérifié côté serveur, jamais lu dans l'URL. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireSession("/espace");
  const id = sp.p ?? "";
  const { data: pay } = /^[0-9a-f-]{36}$/.test(id)
    ? await supabase.from("payments").select("id, request_id").eq("id", id).maybeSingle()
    : { data: null };
  if (!pay) return <section className="wrap section"><h1>Paiement introuvable</h1><Link className="btn" href="/espace">Mon espace</Link></section>;
  let status: string | null = null;
  try { status = await confirmPaid(pay.id); } catch { status = "pending"; }
  const msg = status === "held"
    ? ["Paiement reçu", "Votre argent est conservé en sécurité par GFHS. Le prestataire a été prévenu et ses coordonnées sont maintenant visibles. Validez le travail une fois terminé pour qu'il soit payé."]
    : status === "failed"
      ? ["Paiement non abouti", "Le paiement a été refusé ou annulé. Vous pouvez réessayer depuis votre demande."]
      : ["Paiement en cours de confirmation", "Validez la transaction sur votre téléphone si ce n'est pas encore fait. Cette page se met à jour quand vous la rechargez."];
  return (
    <section className="wrap section">
      <h1>{msg[0]}</h1>
      <p className="sub">{msg[1]}</p>
      <Link className="btn" href={`/demandes/${pay.request_id}`}>Voir ma demande</Link>
    </section>
  );
}
