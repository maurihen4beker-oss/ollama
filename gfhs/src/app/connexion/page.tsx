import Link from "next/link";
import { Flash } from "@/components/Flash";
import { signIn } from "../actions/auth";

export const metadata = { title: "Connexion" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <section className="wrap section">
      <h1>Connexion</h1>
      <p className="sub">Accédez à vos demandes, vos devis et vos paiements.</p>
      <form className="form" action={signIn} style={{ maxWidth: 440 }}>
        <Flash error={sp.erreur} ok={sp.ok} />
        <input type="hidden" name="suite" value={sp.suite ?? "/espace"} />
        <label>E-mail<input id="email" name="email" type="email" autoComplete="email" required /></label>
        <label>Mot de passe<input id="password" name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn" type="submit">Se connecter</button>
        <p className="note">Pas encore de compte ? <Link href="/inscription">Inscrivez-vous</Link> ou <Link href="/inscription?role=provider">devenez prestataire</Link>.</p>
      </form>
    </section>
  );
}
