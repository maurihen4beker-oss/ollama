import Link from "next/link";
import { Icon } from "@/components/Icon";
import { CITIES } from "@/lib/constants";
import { getCategories } from "@/lib/data";

export default async function Home() {
  const cats = await getCategories();
  return (
    <>
      <div className="hero">
        <div className="wrap">
          <h1>Le bon artisan, près de chez vous, en quelques minutes</h1>
          <p>Plombiers, électriciens, couturières, mécaniciens, répétiteurs… Décrivez votre besoin, recevez des devis de prestataires de votre ville et payez par Mobile Money en toute sécurité.</p>
          <form className="search" action="/prestataires">
            <input name="q" placeholder="De quoi avez-vous besoin ? ex. plombier" aria-label="Métier recherché" />
            <select name="ville" aria-label="Ville" defaultValue="">
              <option value="">Toutes les villes</option>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <button className="btn y" type="submit">Rechercher</button>
          </form>
        </div>
      </div>
      <section className="wrap section">
        <h2>Tous les métiers</h2>
        <p className="sub">Choisissez une catégorie pour voir les prestataires disponibles.</p>
        <div className="cats">
          {cats.map((c) => (
            <Link className="cat" key={c.slug} href={`/prestataires?metier=${c.slug}`}>
              <span className="ico"><Icon name={c.icon} /></span>
              <b>{c.name}</b>
            </Link>
          ))}
        </div>
      </section>
      <section className="wrap section">
        <h2>Comment ça marche</h2>
        <p className="sub">Trois étapes, sans vous déplacer.</p>
        <div className="steps">
          <div className="step"><span className="num">1</span><b>Décrivez votre besoin</b><p>Métier, quartier, date souhaitée et budget indicatif en FCFA. C&apos;est gratuit.</p></div>
          <div className="step"><span className="num">2</span><b>Comparez les devis</b><p>Les prestataires de votre ville répondent. Consultez leurs notes, avis et tarifs.</p></div>
          <div className="step"><span className="num">3</span><b>Payez en sécurité</b><p>MTN MoMo, Moov Money, Celtiis Cash ou carte. Le prestataire n&apos;est payé qu&apos;une fois le travail validé par vous.</p></div>
        </div>
        <p style={{ marginTop: 24 }} className="row" >
          <Link className="btn" href="/demandes/nouvelle">Publier une demande</Link>
          <Link className="btn alt" href="/inscription?role=provider">Proposer mes services</Link>
        </p>
      </section>
    </>
  );
}
