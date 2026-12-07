import Link from "next/link";
import { notFound } from "next/navigation";
import { initials } from "@/components/Icon";
import { fcfa, VERIFICATION_STATUS } from "@/lib/constants";
import { getCategories, PROVIDER_COLS, type Provider } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: p } = await supabase.from("provider_profiles").select(PROVIDER_COLS).eq("id", id).maybeSingle<Provider>();
  if (!p) notFound();
  const [{ data: reviews }, cats] = await Promise.all([
    supabase.from("reviews").select("id, author_name, rating, comment, created_at").eq("provider_id", id).order("created_at", { ascending: false }).limit(20),
    getCategories(),
  ]);
  const cat = cats.find((c) => c.slug === p.category);
  return (
    <section className="wrap section">
      <p><Link href="/prestataires">← Retour aux résultats</Link></p>
      <div className="profile">
        <div className="card">
          <div className="ph">
            <div className="av lg">{initials(p.display_name)}</div>
            <div>
              <h1 style={{ fontSize: 32, margin: 0 }}>{p.display_name}</h1>
              <div className="note">{cat?.name} · {p.city}{p.zones ? ` · ${p.zones}` : ""}</div>
            </div>
          </div>
          <div className="tags">
            <span className={p.verification_status === "verified" ? "tag" : "tag y"}>{VERIFICATION_STATUS[p.verification_status]}</span>
            {p.available && <span className="tag y">Disponible</span>}
            <span className="tag">{p.experience_years} ans d&apos;expérience</span>
          </div>
          <p style={{ whiteSpace: "pre-line" }}>{p.bio || "Ce prestataire n'a pas encore rédigé sa présentation."}</p>
          <h2 style={{ marginTop: 12 }}>
            Avis clients {p.rating_count > 0 && <span className="star">★ {Number(p.rating_avg).toFixed(1)}</span>} <small className="note">({p.rating_count})</small>
          </h2>
          {reviews?.length ? reviews.map((r) => (
            <div className="rev" key={r.id}>
              <b>{r.author_name}</b> <span className="star">{"★".repeat(r.rating)}</span>
              {r.comment && <p>{r.comment}</p>}
            </div>
          )) : <p className="note">Pas encore d&apos;avis. Les avis ne peuvent être laissés qu&apos;après une prestation payée sur GFHS.</p>}
        </div>
        <aside className="card sticky">
          <div className="price" style={{ fontSize: 26 }}><small>à partir de </small>{fcfa(p.price_from)}</div>
          <p className="note" style={{ margin: 0 }}>Le prix final est fixé dans le devis, selon le travail.</p>
          <Link className="btn" href={`/demandes/nouvelle?metier=${p.category}&ville=${encodeURIComponent(p.city)}`}>Demander un devis</Link>
          <p className="note" style={{ margin: 0 }}>Paiement sécurisé par Mobile Money : l&apos;argent est conservé par GFHS jusqu&apos;à ce que vous validiez le travail.</p>
        </aside>
      </div>
    </section>
  );
}
