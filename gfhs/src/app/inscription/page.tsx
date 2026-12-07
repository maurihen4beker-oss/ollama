import Link from "next/link";
import { Flash } from "@/components/Flash";
import { CITIES } from "@/lib/constants";
import { signUp } from "../actions/auth";

export const metadata = { title: "Inscription" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const provider = sp.role === "provider";
  return (
    <section className="wrap section">
      <h1>{provider ? "Devenir prestataire GFHS" : "Créer un compte"}</h1>
      <p className="sub">
        {provider
          ? "Particulier, artisan ou entreprise : inscrivez-vous, complétez votre profil et recevez des demandes près de chez vous."
          : "Publiez vos demandes gratuitement et recevez des devis de prestataires de votre ville."}
      </p>
      <div className="radios" style={{ marginBottom: 18 }}>
        <Link className={provider ? "btn alt sm" : "btn sm"} href="/inscription">Je cherche un prestataire</Link>
        <Link className={provider ? "btn sm" : "btn alt sm"} href="/inscription?role=provider">Je propose mes services</Link>
      </div>
      <form className="form" action={signUp}>
        <Flash error={sp.erreur} />
        <input type="hidden" name="role" value={provider ? "provider" : "client"} />
        <div className="two">
          <label>Nom complet<input id="full_name" name="full_name" autoComplete="name" required /></label>
          <label>Téléphone (WhatsApp)<input id="phone" name="phone" inputMode="tel" autoComplete="tel" placeholder="01 97 00 00 00" required /></label>
        </div>
        <div className="two">
          <label>E-mail<input id="email" name="email" type="email" autoComplete="email" required /></label>
          <label>Ville<select id="city" name="city" required defaultValue="">
            <option value="" disabled>Choisir…</option>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select></label>
        </div>
        <label>Mot de passe (8 caractères minimum)<input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
        <label className="chk"><input id="consent" type="checkbox" name="consent" required />
          <span>J&apos;accepte les <Link href="/conditions" target="_blank">conditions d&apos;utilisation</Link> et la <Link href="/confidentialite" target="_blank">politique de confidentialité</Link>. Je comprends que mes données sont traitées par GFHS pour la mise en relation et le paiement.</span></label>
        <label className="chk"><input id="marketing" type="checkbox" name="marketing" />
          <span>J&apos;accepte de recevoir les actualités de GFHS par SMS ou WhatsApp (facultatif).</span></label>
        <button className="btn" type="submit">Créer mon compte</button>
        <p className="note">Déjà inscrit ? <Link href="/connexion">Connectez-vous</Link>.</p>
      </form>
    </section>
  );
}
