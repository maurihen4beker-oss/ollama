import { Flash } from "@/components/Flash";
import { CITIES } from "@/lib/constants";
import { getCategories } from "@/lib/data";
import { requireSession } from "@/lib/session";
import { createRequest } from "../../actions/requests";

export const metadata = { title: "Publier une demande" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { profile } = await requireSession("/demandes/nouvelle");
  const cats = await getCategories();
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return (
    <section className="wrap section">
      <h1>Publier une demande</h1>
      <p className="sub">Gratuit. Les prestataires du métier choisi, dans votre ville, voient votre demande et vous envoient un devis.</p>
      <form className="form" action={createRequest}>
        <Flash error={sp.erreur} />
        <label>Métier recherché<select id="category" name="category" required defaultValue={sp.metier ?? ""}>
          <option value="" disabled>Choisir…</option>
          {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select></label>
        <label>Titre de la demande<input id="title" name="title" required minLength={5} maxLength={120} placeholder="ex. Fuite sous l'évier de la cuisine" /></label>
        <label>Description<textarea id="description" name="description" maxLength={3000} placeholder="Détaillez le travail, les matériaux, l'accès… N'indiquez pas votre adresse exacte : elle sera partagée avec le prestataire choisi." /></label>
        <div className="two">
          <label>Ville<select id="city" name="city" required defaultValue={sp.ville ?? profile.city ?? ""}>
            <option value="" disabled>Choisir…</option>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select></label>
          <label>Quartier<input id="quartier" name="quartier" maxLength={80} placeholder="ex. Fidjrossè" /></label>
        </div>
        <div className="two">
          <label>Date souhaitée<input id="desired_date" name="desired_date" type="date" min={today} defaultValue={today} /></label>
          <label>Budget indicatif (FCFA)<input id="budget" name="budget" type="number" min={0} step={500} placeholder="ex. 15000" /></label>
        </div>
        <button className="btn" type="submit">Publier ma demande</button>
      </form>
    </section>
  );
}
