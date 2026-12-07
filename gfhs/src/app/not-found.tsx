import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap section">
      <h1>Page introuvable</h1>
      <p className="sub">Cette page n&apos;existe pas ou n&apos;est plus disponible.</p>
      <Link className="btn" href="/">Retour à l&apos;accueil</Link>
    </section>
  );
}
