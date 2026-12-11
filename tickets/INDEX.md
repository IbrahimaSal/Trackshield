# Tickets Trackshield

> Une section par version, dans l'ordre de publication. Un nouveau ticket va dans la section de sa version.
> Dans chaque section, les tickets ouverts sont en tête, dans l'ordre de traitement. Progression : `/avancement`.

## v0.1 : démo publique

Une extension installable qui, sur un site réel, affiche des trackers nommés en clair, les données détectées
avec leur explication et un score RGPD (voir [FREE-002](FREE-002.md)). Hors version : le déploiement cloud.

| ID | Titre | Checklist | Priorité | Statut |
|---|---|---|---|---|
| [BUG-041](BUG-041.md) | L'icône de l'extension est un carré bleu uni | - | P1 | À corriger |
| [BUG-006](BUG-006.md) | La CI échoue sur GitHub | — | P1 | À corriger |
| [FREE-003](FREE-003.md) | Dépôt — README public, captures d'écran et licence | — | P1 | À faire |
| [BUG-035](BUG-035.md) | Sur un site chargé, les données et les trackers nommés sont noyés | - | P2 | Corrigé |
| [BUG-032](BUG-032.md) | Le popup et le rapport ne comptent pas les données de la même façon | - | P2 | Corrigé |
| [BUG-031](BUG-031.md) | Une date gardée par le site est comptée comme identifiant publicitaire | - | P2 | Corrigé |
| [BUG-030](BUG-030.md) | Chrome affiche un bouton « Erreurs » sur l'extension | - | P2 | Corrigé |
| [FREE-002](FREE-002.md) | Jalon v0 — clôturer les 4 tickets restants et figer un périmètre démontrable | — | P0 | Fait |
| [BUG-029](BUG-029.md) | Le choix de consentement aux cookies est compté comme identifiant publicitaire | - | P1 | Corrigé |
| [BUG-028](BUG-028.md) | Le popup montre des données sans dire ce que c'est | - | P0 | Corrigé |
| [BUG-002](BUG-002.md) | API — Auth controller manquant (pas de POST /auth/login) | — | P1 | Corrigé |
| [TS-025](TS-025.md) | Plugin — Enrichir les détections PII avec un contexte lisible | — | P1 | Fait |
| [TS-022](TS-022.md) | Plugin — Détection cookies tiers dans headers réseau | — | P1 | Fait |
| [BUG-019](BUG-019.md) | La note baisse pour des détails anodins comme utm_source | - | P1 | Corrigé |
| [BUG-017](BUG-017.md) | Le popup et le rapport peuvent donner deux notes différentes | - | P1 | Corrigé |
| [BUG-016](BUG-016.md) | Le popup garde l'ancienne note pendant le calcul de la nouvelle | - | P1 | Corrigé |
| [BUG-010](BUG-010.md) | Le popup charge des polices depuis Google | — | P1 | Corrigé |
| [BUG-004](BUG-004.md) | Les cookies tiers ne sont jamais détectés | — | P1 | Corrigé |
| [TS-026](TS-026.md) | Plugin — Afficher les trackers avec un nom lisible, une catégorie et une description | — | P0 — CRITIQUE | Fait |
| [FREE-001](FREE-001.md) | Dépôt — sauver les 5 commits orphelins et créer le remote GitHub | — | P0 — CRITIQUE | Fait |
| [TS-020](TS-020.md) | Plugin — Détection via localStorage et cookies first-party | — | P1 | Fait |
| [TS-001](TS-001.md) | API NestJS — PrismaService (connexion PostgreSQL) | 8.6 | P0 | Fait |
| [TS-004](TS-004.md) | API NestJS — Module Events + câblage AppModule | 8.4, 8.1 | P0 | Fait |
| [TS-007](TS-007.md) | Plugin — Vue Trackers Live (LiveFeed) | 3.2 | P0 | Fait |
| [TS-008](TS-008.md) | Plugin — Vue Carte des Flux (FluxView) | 3.3 | P0 | Fait |
| [TS-012](TS-012.md) | tracker-lists — Compilation EasyList / Disconnect / EasyPrivacy | 11.2, 11.3, 11.4, 11.5 | P0 | Fait |
| [TS-014](TS-014.md) | Plugin — Compléter les tests du détecteur PII (≥5 cas) | 7.1 | P0 | Fait |
| [TS-015](TS-015.md) | API NestJS — Tests HTTP controllers (Supertest + SWC) | — | P0 | Fait |
| [TS-017](TS-017.md) | Plugin — Base de connaissance paramètres URL trackers connus | — | P0 | Fait |
| [TS-018](TS-018.md) | Plugin — Détection certaine via formulaires (content script) | — | P0 | Fait |
| [TS-002](TS-002.md) | API NestJS — Module Auth (JWT) | 8.2 | P1 | Fait |
| [TS-003](TS-003.md) | API NestJS — Module Users (inscription / profil) | 8.3 | P1 | Fait |
| [TS-005](TS-005.md) | API NestJS — Module Sync (accès historique cloud) | 8.5 | P1 | Fait |
| [TS-006](TS-006.md) | Analyzer FastAPI — Route rapport d'audit (HTML) | 9.4 | P1 | Fait |
| [TS-009](TS-009.md) | Plugin — Vue Alertes (AlertsView) | 3.4 | P1 | Fait |
| [TS-010](TS-010.md) | Plugin — Vue Rapport d'audit (ReportView) | 3.5 | P1 | Fait |
| [TS-011](TS-011.md) | Plugin — Vue Paramètres (SettingsView) | 3.6 | P1 | Fait |
| [TS-016](TS-016.md) | Plugin — Dédupliquer les détections PII dans le popup | — | P1 | Fait |
| [TS-019](TS-019.md) | Plugin — Affinage regex PII (réduire faux positifs) | — | P1 | Fait |
| [TS-023](TS-023.md) | Plugin — Conformité visuelle popup aux specs design | — | P1 | Fait |
| [TS-013](TS-013.md) | CI/CD — Pipeline de déploiement automatique | 12.3 | P2 | Fait |
| [BUG-001](BUG-001.md) | shared-types — PiiDetection manque certainty/source/label/description | — | P1 | Corrigé |
| [BUG-003](BUG-003.md) | Le popup affiche toujours la note A et le score 100 | — | P0 | Corrigé |
| [BUG-005](BUG-005.md) | Aucune notification ne s'affiche | — | P1 | Corrigé |
| [BUG-009](BUG-009.md) | La note reste A malgré une donnée personnelle transmise | — | P0 | Corrigé |
| [BUG-015](BUG-015.md) | Le rapport échoue dès qu'une page contient un tracker | - | P1 | Corrigé |
| [BUG-018](BUG-018.md) | Une erreur de stockage coupait toutes les notifications | - | P1 | Corrigé |
| [BUG-021](BUG-021.md) | Un site visité peut masquer une partie du rapport téléchargé | - | P2 | Corrigé |

## v0.2 : publication sur le Chrome Web Store

L'extension s'installe depuis le store, sans compte ni serveur : la note et le rapport sont calculés dans l'extension
([TS-032](TS-032.md)). Les bugs qui faussent la note passent avant la mise en public. Hors version : les comptes et la
synchronisation (v1.0).

| ID | Titre | Checklist | Priorité | Statut |
|---|---|---|---|---|
| [TS-032](TS-032.md) | Décision d'architecture : la note est calculée dans l'extension | - | P1 | À faire |
| [TS-033](TS-033.md) | Plugin : calculer la note et le rapport dans l'extension | - | P1 | À faire |
| [BUG-020](BUG-020.md) | Les données envoyées au site visité font baisser sa note | - | P1 | À corriger |
| [BUG-023](BUG-023.md) | Le site visité est compté comme tracker | - | P1 | À corriger |
| [BUG-027](BUG-027.md) | Une chaîne aléatoire est prise pour une adresse e-mail | - | P1 | À corriger |
| [TS-038](TS-038.md) | Plugin : distinguer la fuite de données très sensibles du profilage | - | P1 | À faire |
| [BUG-024](BUG-024.md) | Le popup présente un utm_source comme une donnée personnelle | - | P2 | À corriger |
| [TS-035](TS-035.md) | Publication : permissions minimales et justifiées | - | P1 | À faire |
| [TS-034](TS-034.md) | Publication : politique de confidentialité et déclarations de données | - | P1 | À faire |
| [TS-036](TS-036.md) | Publication : fiche du Chrome Web Store | - | P1 | À faire |
| [TS-037](TS-037.md) | Publication : compte développeur et mise en ligne | - | P1 | À faire |

## v0.3 : alertes utiles

La user story US-02 des spécifications. BUG-012 est traité par BUG-013 et TS-028.

| ID | Titre | Checklist | Priorité | Statut |
|---|---|---|---|---|
| [BUG-037](BUG-037.md) | Les données envoyées par un formulaire ne sont pas détectées | - | P1 | À corriger |
| [TS-028](TS-028.md) | Plugin — Rendre l'écran Alertes accessible et le remplir | — | P1 | À faire |
| [TS-029](TS-029.md) | Plugin : Dire à quoi servent les autres identifiants | - | P2 | À faire |
| [BUG-014](BUG-014.md) | Les écrans Trackers live et Paramètres sont inaccessibles | — | P1 | À corriger |
| [BUG-011](BUG-011.md) | La détection par formulaire n'est pas branchée | — | P2 | À corriger |
| [BUG-036](BUG-036.md) | La localisation s'affiche « lat=•••• » | - | P2 | À corriger |
| [TS-031](TS-031.md) | Plugin : Boutons, durée et réglages des notifications | - | P2 | À faire |
| [BUG-038](BUG-038.md) | Un autre domaine du site visité est pris pour une autre entreprise | - | P2 | À corriger |
| [BUG-013](BUG-013.md) | Les notifications ne respectent pas la règle d'alerte | — | P1 | Corrigé |
| [BUG-012](BUG-012.md) | Notification : le clic ne fait rien et les titres sont mal accordés | — | P2 | Corrigé |
| [TS-027](TS-027.md) | Plugin — Ranger les données du popup selon le destinataire | — | P1 | Fait |

## v1.0 : score et synchronisation fiables

| ID | Titre | Checklist | Priorité | Statut |
|---|---|---|---|---|
| [BUG-025](BUG-025.md) | Deux inscriptions simultanées avec le même e-mail donnent une erreur 500 | - | P2 | À corriger |
| [BUG-026](BUG-026.md) | Le déploiement échouera dès que la CI sera verte sur main | - | P2 | À corriger |
| [BUG-007](BUG-007.md) | Cookies et destinations ignorés dans le score | — | P2 | À corriger |
| [TS-039](TS-039.md) | Cadrage : peser la fuite et le profilage dans la note | - | P2 | Cadrage requis |
| [BUG-008](BUG-008.md) | La synchronisation n'envoie pas de jeton | — | P2 | À corriger |
| [BUG-022](BUG-022.md) | Intercom n'est pas détecté comme tracker | - | P2 | À corriger |
| [BUG-033](BUG-033.md) | La limite d'inscription se contourne par POST /api/users | - | P2 | À corriger |
| [BUG-034](BUG-034.md) | Derrière un proxy, tous les utilisateurs partageraient la même limite de connexion | - | P2 | À corriger |
| [BUG-039](BUG-039.md) | Un onglet laissé ouvert longtemps peut remplir le stockage et figer le popup | - | P2 | À corriger |
| [BUG-040](BUG-040.md) | Un test HTTP de l'API échoue de temps en temps | - | P2 | À corriger |
| [TS-030](TS-030.md) | Mettre l'API en ligne | - | P2 | À faire |

## v2.0 : détections avancées

Les alertes sur les mots de passe, cartes bancaires et jetons (spécifications 2.3) n'ont pas encore de ticket.

| ID | Titre | Checklist | Priorité | Statut |
|---|---|---|---|---|
| [TS-021](TS-021.md) | Cadrage — Détection de fingerprinting navigateur | — | P2 | Cadrage requis |
| [TS-024](TS-024.md) | Cadrage — Détection des trackers CNAME-cloakés | — | P2 | Cadrage requis |
