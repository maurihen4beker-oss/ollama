import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import { LogoMark } from "@/components/Logo";
import { getSession } from "@/lib/session";
import { signOut } from "./actions/auth";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: { default: "GFHS · Le bon artisan, près de chez vous", template: "%s · GFHS" },
  description:
    "GFHS (Global F House Service) met en relation, au Bénin, les particuliers et les artisans et prestataires de services. Devis rapides, paiement Mobile Money sécurisé.",
};
export const viewport: Viewport = { themeColor: "#008751" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await getSession();
  return (
    <html lang="fr" className={jakarta.variable}>
      <body>
        <header className="site">
          <div className="wrap bar">
            <Link className="logo" href="/">
              <LogoMark />
              <span>GFHS <small>Global F House Service</small></span>
            </Link>
            <nav className="top" aria-label="Navigation principale">
              <Link href="/prestataires">Trouver un prestataire</Link>
              <Link href="/demandes/nouvelle">Publier une demande</Link>
              {profile ? (
                <>
                  <Link href="/espace">Mon espace</Link>
                  {profile.role === "admin" && <Link href="/admin">Administration</Link>}
                  <form action={signOut}><button className="btn alt sm" type="submit">Déconnexion</button></form>
                </>
              ) : (
                <>
                  <Link href="/connexion">Connexion</Link>
                  <Link className="btn y sm" href="/inscription?role=provider">Devenir prestataire</Link>
                </>
              )}
            </nav>
          </div>
          <div className="flag"><i /><i /><i /></div>
        </header>
        <main>{children}</main>
        <footer className="site">
          <div className="wrap row">
            <span>© {new Date().getFullYear()} GFHS · Global F House Service · Bénin</span>
            <nav aria-label="Informations légales">
              <Link href="/confidentialite">Confidentialité</Link>
              <Link href="/conditions">Conditions d&apos;utilisation</Link>
              <Link href="/compte">Mes données</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
