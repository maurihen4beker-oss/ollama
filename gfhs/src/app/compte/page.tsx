import Link from "next/link";
import { Flash } from "@/components/Flash";
import { requireSession } from "@/lib/session";
import { deleteAccount } from "../actions/account";

export const metadata = { title: "Mes données" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { user, profile } = await requireSession("/compte");
  return (
    <section className="wrap section prose">
      <h1>Mes données personnelles</h1>
      <Flash error={sp.erreur} />
      <p>Compte : <b>{user.email}</b> · {profile.phone} · {profile.city}</p>
      <h2>Télécharger mes données</h2>
      <p>Recevez une copie complète de vos informations (profil, demandes, devis, paiements, avis) au format JSON.</p>
      <a className="btn alt" href="/compte/export">Télécharger mes données</a>
      <h2>Rectifier mes informations</h2>
      <p>Les informations prestataire se modifient depuis <Link href="/prestataire/profil">votre profil</Link>. Pour corriger votre nom, votre téléphone ou votre e-mail, écrivez à l&apos;adresse indiquée dans la <Link href="/confidentialite">politique de confidentialité</Link>.</p>
      <h2>Supprimer mon compte</h2>
      <p>La suppression est définitive : profil, demandes, devis, avis et pièce d&apos;identité sont effacés. Les traces de paiement sont conservées sans lien avec votre identité, pour les obligations comptables.</p>
      <form className="form" action={deleteAccount} style={{ maxWidth: 420 }}>
        <label>Tapez SUPPRIMER pour confirmer<input id="confirm" name="confirm" autoComplete="off" required /></label>
        <button className="btn danger" type="submit">Supprimer définitivement mon compte</button>
      </form>
    </section>
  );
}
