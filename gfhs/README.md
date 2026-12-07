# GFHS · Global F House Service

Plateforme béninoise de mise en relation entre les personnes qui ont besoin d'une prestation
et les particuliers, artisans et entreprises qui la réalisent.

- **Clients** : publient une demande gratuitement, comparent les devis, paient par Mobile Money.
- **Prestataires** : créent leur profil, font vérifier leur identité, envoient des devis, sont payés sur leur compte Mobile Money.
- **GFHS** : garde le paiement en séquestre jusqu'à la validation du travail, puis verse le prestataire en retenant une commission.

## Technologies

| Rôle | Outil |
|---|---|
| Application web | Next.js 16 (App Router, Server Actions), TypeScript |
| Base de données, comptes, fichiers | Supabase (PostgreSQL + Row Level Security, Auth, Storage) |
| Paiements | FedaPay : MTN MoMo, Moov Money, Celtiis Cash, cartes ; versements (payouts) |
| Hébergement conseillé | Vercel |

## Parcours et paiement

```
Client publie une demande ──► prestataires du même métier et de la même ville la voient
Prestataire envoie un devis ──► client accepte ──► paiement FedaPay (Mobile Money / carte)
FedaPay confirme (webhook signé + revérification) ──► paiement « en séquestre », coordonnées partagées
Client valide le travail ──► versement FedaPay au prestataire (montant − commission) ──► avis
```

Le statut d'un paiement n'est jamais lu dans l'URL de retour : il est toujours revérifié auprès de l'API FedaPay.

## Protection des données (Bénin : Code du numérique, livre V ; APDP)

- Consentement explicite à l'inscription, consentement séparé pour les messages promotionnels.
- Données publiques du prestataire séparées des données privées (`provider_private` : pièce d'identité, numéro de versement).
- RLS sur toutes les tables, testée : chacun ne lit que ce qui le concerne ; les paiements ne sont écrits que par le serveur.
- Pièces d'identité dans un espace de stockage privé, consultées par l'administration via des liens temporaires (10 min).
- Téléphones partagés seulement entre le client et le prestataire retenu, après paiement.
- Page **Mes données** : export JSON complet et suppression du compte (les paiements sont conservés, rendus anonymes).
- Pages `/confidentialite` et `/conditions` : modèles à compléter (raison sociale, adresse, contact) et à faire relire par un juriste.

**Avant le lancement** : déclarer le traitement à l'APDP (dont les transferts hors du Bénin vers Supabase et l'hébergeur).

## Mise en route

### 1. Supabase
1. Créer un projet sur https://supabase.com (région la plus proche : Europe, par exemple `eu-west`).
2. Dans **SQL Editor**, exécuter `supabase/migrations/0001_init.sql` (ou `supabase db push` avec la CLI).
3. **Authentication > URL Configuration** : mettre l'URL du site, et ajouter `https://<domaine>/auth/confirm` aux URL de redirection.
4. Récupérer l'URL du projet, la clé publiable et la clé secrète (**Project Settings > API Keys**).

### 2. FedaPay
1. Créer un compte marchand sur https://fedapay.com et compléter le dossier (KYC) pour passer en production.
2. Récupérer la clé secrète **sandbox** (`sk_sandbox_...`) pour les tests.
3. **Webhooks** : ajouter `https://<domaine>/api/fedapay/webhook`, cocher `transaction.*` et `payout.failed`, copier le secret (`wh_...`).
4. Vérifier dans le tableau de bord les codes de mode de versement (`mtn_open`, `moov`, `sbin` pour Celtiis) utilisés dans `src/lib/fedapay.ts`.
5. Approvisionner le solde de versement : les payouts sont prélevés sur le solde FedaPay du compte GFHS.

### 3. Lancer en local
```bash
cp .env.example .env.local   # puis remplir les valeurs
npm install
npm run dev                  # http://localhost:3000
```
Pour tester le webhook en local, exposer le port 3000 (par exemple avec un tunnel) et déclarer cette URL dans FedaPay.

### 4. Créer le premier administrateur
Après s'être inscrit sur le site, exécuter dans Supabase :
```sql
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'votre@email');
```
L'administration est ensuite accessible sur `/admin` (vérifications d'identité, versements bloqués, derniers paiements).

### 5. Mettre en ligne
Importer le dépôt dans Vercel, renseigner les variables de `.env.example` (avec `FEDAPAY_ENVIRONMENT=live` et la clé `sk_live_...` en production), puis brancher le nom de domaine.

## Structure

```
supabase/migrations/0001_init.sql   schéma, RLS, déclencheurs, stockage, métiers de départ
src/proxy.ts                        rafraîchit la session, protège les pages privées
src/lib/fedapay.ts                  paiement, versement, vérification des webhooks
src/lib/payments.ts                 séquestre : confirmation de paiement, versement au prestataire
src/app/actions/                    actions serveur (comptes, demandes, devis, profil, admin, données)
src/app/                            pages
```

## Suite prévue

- Notifications SMS / WhatsApp aux prestataires quand une demande arrive dans leur zone.
- Messagerie interne client ↔ prestataire.
- Gestion des litiges et remboursements depuis l'administration.
- Photos jointes aux demandes et portfolio des prestataires.
- Application mobile (PWA puis stores).
