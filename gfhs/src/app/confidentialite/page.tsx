import Link from "next/link";

export const metadata = { title: "Politique de confidentialité" };

// À compléter par l'éditeur (raison sociale, adresse, contact) et à faire relire par un juriste
// avant la mise en ligne. Le traitement doit être déclaré à l'APDP.
const EDITEUR = { nom: "GFHS (Global F House Service)", adresse: "[adresse du siège à compléter]", email: "[e-mail de contact à compléter]" };

export default function Page() {
  return (
    <section className="wrap section prose">
      <h1>Politique de confidentialité</h1>
      <p className="note">Dernière mise à jour : version de lancement.</p>
      <p>
        Cette politique explique quelles données {EDITEUR.nom} collecte, pourquoi, combien de temps elle les conserve et quels sont vos droits.
        Elle s&apos;applique conformément à la loi n° 2017-20 du 20 avril 2018 portant Code du numérique en République du Bénin (livre V, protection des données à caractère personnel)
        et sous le contrôle de l&apos;Autorité de Protection des Données à caractère Personnel (APDP).
      </p>

      <h2>Responsable du traitement</h2>
      <p>{EDITEUR.nom}, {EDITEUR.adresse}. Contact : {EDITEUR.email}.</p>

      <h2>Données collectées</h2>
      <div className="scroll"><table>
        <thead><tr><th>Données</th><th>Qui</th><th>Pourquoi</th><th>Conservation</th></tr></thead>
        <tbody>
          <tr><td>Nom, e-mail, téléphone, ville</td><td>Tous</td><td>Créer le compte, mettre en relation, envoyer les notifications</td><td>Durée du compte</td></tr>
          <tr><td>Demandes (description, quartier, date, budget)</td><td>Clients</td><td>Permettre aux prestataires de proposer un devis</td><td>Durée du compte</td></tr>
          <tr><td>Profil public (nom affiché, métier, tarifs, présentation)</td><td>Prestataires</td><td>Être trouvé par les clients</td><td>Durée du compte</td></tr>
          <tr><td>Pièce d&apos;identité</td><td>Prestataires</td><td>Vérifier l&apos;identité et protéger les clients</td><td>Durée du compte ; supprimée à la clôture</td></tr>
          <tr><td>Numéro Mobile Money de versement</td><td>Prestataires</td><td>Verser le paiement des prestations</td><td>Durée du compte</td></tr>
          <tr><td>Paiements (montant, date, référence)</td><td>Tous</td><td>Exécuter le paiement, obligations comptables et fiscales</td><td>10 ans, rendus anonymes à la clôture du compte</td></tr>
          <tr><td>Avis</td><td>Clients</td><td>Informer les autres clients</td><td>Durée du compte du prestataire</td></tr>
        </tbody>
      </table></div>
      <p>Base légale : l&apos;exécution du service que vous demandez, votre consentement (recueilli à l&apos;inscription, et séparément pour les messages promotionnels) et nos obligations légales pour les paiements.</p>

      <h2>Qui voit vos données</h2>
      <ul>
        <li>Les autres utilisateurs voient uniquement le profil public des prestataires et les avis.</li>
        <li>Vos coordonnées téléphoniques ne sont partagées qu&apos;entre le client et le prestataire retenu, une fois le paiement effectué.</li>
        <li>La pièce d&apos;identité n&apos;est consultée que par l&apos;équipe GFHS chargée des vérifications, via des liens temporaires.</li>
        <li>Prestataires techniques : Supabase (hébergement de la base de données), FedaPay (paiement Mobile Money et carte), et l&apos;hébergeur du site. GFHS ne voit jamais votre code PIN Mobile Money ni vos numéros de carte.</li>
      </ul>
      <p>Certains de ces prestataires hébergent les données hors du Bénin. Ces transferts sont encadrés par contrat et déclarés à l&apos;APDP.</p>

      <h2>Sécurité</h2>
      <p>Connexions chiffrées (HTTPS), accès aux données limité par des règles de sécurité au niveau de la base, pièces d&apos;identité stockées dans un espace privé, paiements traités par un prestataire agréé.</p>

      <h2>Vos droits</h2>
      <p>Vous pouvez à tout moment accéder à vos données, les rectifier, les exporter, vous opposer à leur traitement ou demander leur suppression.</p>
      <ul>
        <li><Link href="/compte">Télécharger ou supprimer mes données</Link> directement depuis votre compte.</li>
        <li>Pour toute autre demande : {EDITEUR.email}. Réponse sous 30 jours.</li>
        <li>Vous pouvez aussi saisir l&apos;APDP si vous estimez que vos droits ne sont pas respectés.</li>
      </ul>
    </section>
  );
}
