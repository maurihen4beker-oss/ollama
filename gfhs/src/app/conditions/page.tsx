export const metadata = { title: "Conditions d'utilisation" };

// Modèle à faire valider par un juriste avant la mise en ligne.
export default function Page() {
  const rate = Math.round(Number(process.env.GFHS_COMMISSION_RATE ?? "0.10") * 100);
  return (
    <section className="wrap section prose">
      <h1>Conditions d&apos;utilisation</h1>
      <h2>1. Le service</h2>
      <p>GFHS est une plateforme de mise en relation entre des personnes qui ont besoin d&apos;une prestation (les clients) et des particuliers, artisans ou entreprises qui la réalisent (les prestataires). GFHS n&apos;exécute pas les prestations : le contrat de prestation est conclu directement entre le client et le prestataire.</p>
      <h2>2. Inscription</h2>
      <p>L&apos;inscription est gratuite et réservée aux personnes majeures. Les informations fournies doivent être exactes. Un prestataire peut faire vérifier son identité ; le badge « Identité vérifiée » ne garantit pas la qualité du travail.</p>
      <h2>3. Devis et paiement</h2>
      <ul>
        <li>Le client accepte un devis et paie son montant via FedaPay (MTN MoMo, Moov Money, Celtiis Cash ou carte).</li>
        <li>Le montant est conservé par GFHS (séquestre) jusqu&apos;à ce que le client confirme que la prestation est réalisée.</li>
        <li>À la confirmation, GFHS verse au prestataire le montant du devis diminué de la commission de service de {rate} %.</li>
        <li>En cas de litige signalé avant la confirmation, GFHS examine la situation avec les deux parties et peut rembourser tout ou partie du montant au client.</li>
        <li>Tout paiement en dehors de la plateforme pour une mise en relation obtenue sur GFHS est interdit et prive les parties de la protection du séquestre.</li>
      </ul>
      <h2>4. Obligations des prestataires</h2>
      <p>Le prestataire réalise le travail selon le devis accepté, avec soin et dans le respect des règles de son métier. Il est responsable de ses obligations fiscales et sociales.</p>
      <h2>5. Avis</h2>
      <p>Seuls les clients ayant payé une prestation via GFHS peuvent laisser un avis. Les avis injurieux ou mensongers peuvent être retirés.</p>
      <h2>6. Suspension</h2>
      <p>GFHS peut suspendre un compte en cas de fraude, de faux documents, de comportement dangereux ou de non-respect de ces conditions.</p>
      <h2>7. Droit applicable</h2>
      <p>Ces conditions sont soumises au droit béninois. À défaut d&apos;accord amiable, les tribunaux de Cotonou sont compétents.</p>
    </section>
  );
}
