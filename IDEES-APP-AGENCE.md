# Idées 2e app & tableau de bord agence — récap

> Document de travail à copier dans le nouveau projet. Pour reprendre le
> contexte avec Claude : ouvre le nouveau dossier et dis « lis IDEES-APP-AGENCE.md ».

Contexte : l'auteur (Mohamed) a déjà construit **KyzenDay**, une PWA React +
Vite + Supabase pour aide à domicile intérimaire (suivi heures, km, budget,
planning, km déductibles, relevé par agence). Il a déjà de **vrais
utilisateurs** (intervenant·es). Il cherche une 2e app, idéalement à vendre
aux **agences d'intérim / placement** du domaine de l'aide à domicile
(Vaud / Genève : FICOBA, One Placement, OKJob, etc.).

---

## 1. Idées de 2e app (classées par pertinence)

**Dans le domaine (réseau + utilisateurs déjà là)**
1. **App côté bénéficiaire / famille** — la famille suit les passages des
   aides, les transmissions, les rappels médicaments, communique avec les
   intervenants.
2. **App côté agence (tableau de bord)** — gérer le pool d'intervenants,
   disponibilités, missions, et surtout **centraliser les heures validées**.
3. **Échange / remplacement de shifts entre collègues** — "qui prend ma
   tournée demain ?", avec validation.

**Frontalier (marché large en Suisse romande)**
4. **Boîte à outils frontalier** — convertisseur CHF/EUR temps réel, suivi
   km, rappels fiscaux CH vs France, comparateur de salaire net par canton.

**Généraliser KyzenDay**
5. **Tracker heures + km + frais pour tout pro mobile** — livreurs,
   commerciaux, artisans, infirmiers libéraux. Même moteur, public 10× plus
   large.

---

## 2. Ce qu'on peut vendre aux agences (par force de vente)

### 🎯 #1 — Collecte + validation automatique des heures (le plus vendeur)
Les agences galèrent à récupérer les heures des intérimaires (papier, Excel,
erreurs, litiges). On leur vend un **tableau de bord** où les heures de leurs
intervenants arrivent **déjà saisies et validées** (via l'app travailleur,
type KyzenDay).
- **ROI** : facturation au CMS plus rapide, paie plus rapide, moins de litiges.
- C'est le pain n°1 → point de départ recommandé.

### #2 — Dispatch / matching des missions
Voir **qui est dispo** et attribuer une mission en 2 clics, avec confirmation
du travailleur.
- **ROI** : remplir plus de missions, plus vite = plus de chiffre.

### #3 — Suivi de conformité / documents
Alertes : diplômes/permis frontalier/assurance RC/visite médicale qui
expirent, repos légal entre services, heures max.
- **ROI** : évite les problèmes légaux et les missions données à quelqu'un de
  non à jour.

### #4 — Portail travailleur en marque blanche
Vendre KyzenDay **aux couleurs de l'agence** pour ses intérimaires.
- **Argument** : "vos intervenants ont un super outil, estampillé votre agence".

**Avantage clé** : des travailleurs utilisent DÉJÀ KyzenDay. Pitch :
> "Vos intérimaires saisissent déjà leurs heures/km proprement — je vous donne
> le tableau de bord qui centralise tout, validé, prêt à facturer."

---

## 3. MVP "Tableau de bord agence" (à construire en premier)

Produit : une app web (dashboard) pour l'agence, connectée aux données des
travailleurs.

**Fonctions MVP (strict minimum qui crée de la valeur) :**
1. **Liste des intervenants** de l'agence (ceux qui ont lié leur compte).
2. **Heures du mois par intervenant**, avec statut (en attente / validé).
3. **Validation en 1 clic** par l'agence (ou demande de correction).
4. **Export facturation** : total heures par intervenant / par CMS, en
   CSV/PDF, prêt à envoyer au CMS et à la paie.
5. **Vue par mission / CMS** : qui a travaillé où, combien d'heures.

**Plus tard (v2) :**
- Dispatch des missions + confirmation travailleur.
- Suivi conformité (documents, échéances).
- Km / frais à valider.
- Notifications push.

**Comment ça se connecte aux données travailleurs :**
- Le travailleur (dans KyzenDay) **autorise** une agence à voir ses heures
  validées (consentement explicite, RGPD).
- Côté Supabase : une table de liaison `agency_members` (agence ↔ user), et
  les heures restent la propriété du travailleur ; l'agence ne voit que ce
  qui la concerne (RLS stricte).
- Important : **confidentialité** — l'agence ne voit JAMAIS le budget perso,
  le salaire estimé, ni les heures faites pour une AUTRE agence.

---

## 4. Modèle de prix (piste)

- **Abonnement mensuel par agence** : ex. X CHF/mois de base
  + petit montant par intervenant actif (ex. quelques CHF / intervenant / mois).
- Essai gratuit 30 jours pour lever la friction.
- Valeur à mettre en avant : temps admin économisé + litiges évités + paie
  plus rapide (chiffrer en heures de secrétariat gagnées).

---

## 5. Stack technique (réutiliser l'existant)

- **React + Vite + Tailwind v4** (comme KyzenDay).
- **Supabase** : Auth, Postgres + RLS, Edge Functions. Potentiellement le
  **même projet Supabase** que KyzenDay pour partager les données
  travailleurs (avec RLS et tables de liaison), ou un projet séparé qui lit
  les heures via une API/consentement.
- **PWA** (installable, hors-ligne) comme KyzenDay.
- Déploiement **Vercel** (auto-deploy via GitHub), même workflow.

---

## 6. Prochaines étapes suggérées

1. Valider l'intérêt : parler à 1-2 agences (ou responsables de planning)
   pour confirmer que la collecte/validation des heures est bien LE pain.
2. Définir le consentement travailleur → agence (écran "partager mes heures
   avec l'agence X").
3. Construire le MVP dashboard (fonctions 1 à 5 ci-dessus).
4. Pilote gratuit avec une agence, puis facturer.

> Rappel : ne jamais exposer de clés `service_role` côté client ; toute
> opération privilégiée passe par une Edge Function. Respecter le RGPD/LPD
> (consentement, droit à l'export et à la suppression).
