import Link from "next/link";
import { fcfa, REQUEST_STATUS, VERIFICATION_STATUS } from "@/lib/constants";
import { getCategories } from "@/lib/data";
import { requireSession } from "@/lib/session";

export const metadata = { title: "Mon espace" };

type Req = { id: string; title: string; city: string; quartier: string; status: string; budget: number | null; category: string; created_at: string };

function ReqList({ items, cat, empty }: { items: Req[]; cat: Record<string, string>; empty: React.ReactNode }) {
  if (!items.length) return <div className="empty">{empty}</div>;
  return (
    <div className="list">
      {items.map((r) => (
        <Link key={r.id} className="card" href={`/demandes/${r.id}`} style={{ textDecoration: "none", color: "inherit" }}>
          <div className="row"><h3>{r.title}</h3><span className="tag y">{REQUEST_STATUS[r.status]}</span></div>
          <span className="note">{cat[r.category]} · {r.city}{r.quartier ? `, ${r.quartier}` : ""} · budget {r.budget ? fcfa(r.budget) : "non précisé"}</span>
        </Link>
      ))}
    </div>
  );
}

export default async function Page() {
  const { supabase, user, profile } = await requireSession("/espace");
  const cats = await getCategories();
  const cat = Object.fromEntries(cats.map((c) => [c.slug, c.name]));
  const cols = "id, title, city, quartier, status, budget, category, created_at";
  const { data: mine } = await supabase.from("requests").select(cols).eq("client_id", user.id).order("created_at", { ascending: false });

  if (profile.role !== "provider") {
    return (
      <section className="wrap section">
        <div className="row"><div><h1>Bonjour {profile.full_name.split(" ")[0]}</h1><p className="sub">Vos demandes et leurs devis.</p></div><Link className="btn" href="/demandes/nouvelle">Nouvelle demande</Link></div>
        <ReqList items={(mine ?? []) as Req[]} cat={cat} empty={<>Aucune demande pour le moment. <Link href="/demandes/nouvelle">Publiez votre première demande</Link>.</>} />
        <p className="note" style={{ marginTop: 24 }}>Vous proposez aussi des services ? <Link href="/prestataire/profil">Créez votre profil prestataire</Link>.</p>
      </section>
    );
  }

  const { data: pp } = await supabase.from("provider_profiles").select("category, city, verification_status, active").eq("id", user.id).maybeSingle();
  const [{ data: open }, { data: myQuotes }] = await Promise.all([
    pp ? supabase.from("requests").select(cols).eq("status", "open").eq("category", pp.category).eq("city", pp.city).neq("client_id", user.id).order("created_at", { ascending: false }).limit(50) : Promise.resolve({ data: [] }),
    supabase.from("quotes").select("id, amount, status, request_id, requests(title, status)").eq("provider_id", user.id).order("created_at", { ascending: false }),
  ]);
  const quoted = new Set((myQuotes ?? []).map((q) => q.request_id));
  return (
    <section className="wrap section">
      <h1>Espace prestataire</h1>
      {!pp ? (
        <div className="alert">Votre profil prestataire n&apos;est pas encore créé. <Link href="/prestataire/profil">Complétez-le</Link> pour recevoir des demandes.</div>
      ) : (
        <p className="row" style={{ justifyContent: "flex-start" }}>
          <span className="tag">{cat[pp.category]} · {pp.city}</span>
          <span className={pp.verification_status === "verified" ? "tag" : "tag y"}>{VERIFICATION_STATUS[pp.verification_status]}</span>
          <Link href="/prestataire/profil">Modifier mon profil</Link>
          <Link href={`/prestataires/${user.id}`}>Voir ma page publique</Link>
        </p>
      )}
      <h2 style={{ marginTop: 20 }}>Demandes dans votre zone</h2>
      <p className="sub">Demandes ouvertes pour votre métier à {pp?.city ?? "votre ville"}.</p>
      <ReqList items={((open ?? []) as Req[]).filter((r) => !quoted.has(r.id))} cat={cat} empty="Aucune nouvelle demande pour le moment." />
      <h2 style={{ marginTop: 28 }}>Mes devis</h2>
      {myQuotes?.length ? (
        <div className="scroll"><table>
          <thead><tr><th>Demande</th><th>Montant</th><th>Statut</th></tr></thead>
          <tbody>{myQuotes.map((q) => {
            const rq = q.requests as unknown as { title: string } | null;
            return <tr key={q.id}><td><Link href={`/demandes/${q.request_id}`}>{rq?.title}</Link></td><td className="price">{fcfa(q.amount)}</td><td>{q.status === "accepted" ? "Accepté et payé" : q.status === "rejected" ? "Non retenu" : "En attente"}</td></tr>;
          })}</tbody>
        </table></div>
      ) : <div className="empty">Vous n&apos;avez encore envoyé aucun devis.</div>}
      {!!mine?.length && <><h2 style={{ marginTop: 28 }}>Mes demandes en tant que client</h2><ReqList items={mine as Req[]} cat={cat} empty="" /></>}
    </section>
  );
}
