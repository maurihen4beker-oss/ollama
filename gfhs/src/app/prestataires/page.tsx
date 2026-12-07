import Link from "next/link";
import { ProviderCard } from "@/components/ProviderCard";
import { CITIES } from "@/lib/constants";
import { getCategories, PROVIDER_COLS, type Provider } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Trouver un prestataire" };

type SP = { q?: string; metier?: string; ville?: string; tri?: string; verifie?: string; dispo?: string };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const cats = await getCategories();
  const catName = Object.fromEntries(cats.map((c) => [c.slug, c.name]));
  let metier = sp.metier ?? "";
  const q = (sp.q ?? "").trim();
  // Une recherche libre qui correspond à un métier devient un filtre de métier.
  if (!metier && q) {
    const m = cats.find((c) => c.name.toLowerCase().includes(q.toLowerCase()) || q.toLowerCase().includes(c.slug));
    if (m) metier = m.slug;
  }
  const supabase = await createClient();
  let req = supabase.from("provider_profiles").select(PROVIDER_COLS).eq("active", true).limit(60);
  if (metier) req = req.eq("category", metier);
  if (sp.ville) req = req.eq("city", sp.ville);
  if (sp.verifie) req = req.eq("verification_status", "verified");
  if (sp.dispo) req = req.eq("available", true);
  if (q && !metier) req = req.or(`display_name.ilike.%${q.replace(/[%,()]/g, "")}%,bio.ilike.%${q.replace(/[%,()]/g, "")}%`);
  if (sp.tri === "prix") req = req.order("price_from", { ascending: true });
  else if (sp.tri === "avis") req = req.order("rating_count", { ascending: false });
  else req = req.order("rating_avg", { ascending: false }).order("rating_count", { ascending: false });
  const { data } = await req;
  const list = (data ?? []) as Provider[];

  return (
    <section className="wrap section">
      <h1>Trouver un prestataire</h1>
      <p className="sub">{list.length} prestataire{list.length > 1 ? "s" : ""} trouvé{list.length > 1 ? "s" : ""}.</p>
      <div className="layout">
        <form className="panel sticky" action="/prestataires">
          <label>Recherche<input id="q" name="q" defaultValue={metier ? "" : q} placeholder="Nom ou spécialité" /></label>
          <label>Métier<select id="metier" name="metier" defaultValue={metier}>
            <option value="">Tous les métiers</option>
            {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select></label>
          <label>Ville<select id="ville" name="ville" defaultValue={sp.ville ?? ""}>
            <option value="">Toutes les villes</option>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select></label>
          <label>Tri<select id="tri" name="tri" defaultValue={sp.tri ?? "note"}>
            <option value="note">Meilleure note</option>
            <option value="prix">Prix croissant</option>
            <option value="avis">Plus d&apos;avis</option>
          </select></label>
          <label className="chk"><input id="verifie" type="checkbox" name="verifie" value="1" defaultChecked={!!sp.verifie} /> Identité vérifiée uniquement</label>
          <label className="chk"><input id="dispo" type="checkbox" name="dispo" value="1" defaultChecked={!!sp.dispo} /> Disponible</label>
          <button className="btn" type="submit">Filtrer</button>
          <Link className="btn alt" href="/prestataires">Réinitialiser</Link>
        </form>
        <div>
          {list.length ? (
            <div className="grid">{list.map((p) => <ProviderCard key={p.id} p={p} categoryName={catName[p.category] ?? p.category} />)}</div>
          ) : (
            <div className="empty">Aucun prestataire ne correspond. Élargissez la recherche ou <Link href="/demandes/nouvelle">publiez une demande</Link> : les prestataires de votre ville seront prévenus.</div>
          )}
        </div>
      </div>
    </section>
  );
}
