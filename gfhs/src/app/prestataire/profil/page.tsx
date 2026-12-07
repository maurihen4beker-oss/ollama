import { Flash } from "@/components/Flash";
import { CITIES, PAYOUT_METHODS, VERIFICATION_STATUS } from "@/lib/constants";
import { getCategories, PROVIDER_COLS, type Provider } from "@/lib/data";
import { requireSession } from "@/lib/session";
import { saveProviderProfile } from "../../actions/provider";

export const metadata = { title: "Mon profil prestataire" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, user, profile } = await requireSession("/prestataire/profil");
  const [cats, { data: p }, { data: priv }] = await Promise.all([
    getCategories(),
    supabase.from("provider_profiles").select(PROVIDER_COLS).eq("id", user.id).maybeSingle<Provider>(),
    supabase.from("provider_private").select("payout_method, payout_phone, id_document_path").eq("id", user.id).maybeSingle(),
  ]);
  return (
    <section className="wrap section">
      <h1>Mon profil prestataire</h1>
      <p className="sub">Ces informations apparaissent sur votre page publique, sauf la pièce d&apos;identité et le numéro de versement, qui restent privés.</p>
      <form className="form" action={saveProviderProfile}>
        <Flash error={sp.erreur} ok={sp.ok} />
        {p && <p className="row" style={{ justifyContent: "flex-start" }}><span className={p.verification_status === "verified" ? "tag" : "tag y"}>{VERIFICATION_STATUS[p.verification_status]}</span></p>}
        <div className="two">
          <label>Nom affiché<input id="display_name" name="display_name" required defaultValue={p?.display_name ?? profile.full_name} placeholder="ex. Koffi Agossou ou Garage Sèna Auto" /></label>
          <label>Métier principal<select id="category" name="category" required defaultValue={p?.category ?? ""}>
            <option value="" disabled>Choisir…</option>
            {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select></label>
        </div>
        <div className="two">
          <label>Ville<select id="city" name="city" required defaultValue={p?.city ?? profile.city ?? ""}>
            <option value="" disabled>Choisir…</option>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select></label>
          <label>Quartiers desservis<input id="zones" name="zones" defaultValue={p?.zones ?? ""} placeholder="ex. Akpakpa, Cadjèhoun, Godomey" /></label>
        </div>
        <div className="two">
          <label>Tarif à partir de (FCFA)<input id="price_from" name="price_from" type="number" min={0} step={500} required defaultValue={p?.price_from ?? ""} /></label>
          <label>Années d&apos;expérience<input id="experience_years" name="experience_years" type="number" min={0} max={70} defaultValue={p?.experience_years ?? 0} /></label>
        </div>
        <label>Présentation<textarea id="bio" name="bio" maxLength={2000} defaultValue={p?.bio ?? ""} placeholder="Vos spécialités, réalisations, façon de travailler…" /></label>
        <label className="chk"><input id="available" type="checkbox" name="available" defaultChecked={p?.available ?? true} /> Je suis disponible pour de nouvelles demandes</label>

        <fieldset className="panel">
          <legend className="note">Paiements</legend>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Recevoir mes paiements sur</span>
          <div className="radios">
            {Object.entries(PAYOUT_METHODS).map(([k, v]) => (
              <label key={k}><input type="radio" name="payout_method" value={k} defaultChecked={(priv?.payout_method ?? "mtn") === k} /> {v}</label>
            ))}
          </div>
          <label>Numéro Mobile Money<input id="payout_phone" name="payout_phone" inputMode="tel" required defaultValue={priv?.payout_phone ?? profile.phone} /></label>
        </fieldset>

        <fieldset className="panel">
          <legend className="note">Vérification d&apos;identité</legend>
          <label>Pièce d&apos;identité : CIP, CNI ou passeport (JPG, PNG, PDF, 5 Mo max.)<input id="id_document" name="id_document" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" /></label>
          <p className="note" style={{ margin: 0 }}>
            {priv?.id_document_path ? "Une pièce a déjà été transmise. Envoyez-en une nouvelle uniquement si elle a été refusée ou a expiré. " : ""}
            La pièce est stockée de façon chiffrée et n&apos;est consultée que par l&apos;équipe GFHS pour vérifier votre identité. Elle n&apos;est jamais montrée aux clients.
          </p>
        </fieldset>
        <button className="btn" type="submit">Enregistrer mon profil</button>
      </form>
    </section>
  );
}
