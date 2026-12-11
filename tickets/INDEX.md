# Tickets Trackshield

> Dernière mise à jour par `/progress` — 2026-04-10
> Score global : **66/66 (100%)** — checklist de base complète · 3 tickets produit actifs (TS-022, TS-025, BUG-002)
> Jalon v0 ajouté le 2026-11-12 depuis `dc/PLAN_ACTION_PROJETS.md` : objectif publication GitHub et v0 démontrable.

## Jalon v0 — publication (plan d'action freelance)

| ID | Titre | Priorité | Effort | Statut |
|---|---|---|---|---|
| [FREE-001](FREE-001.md) | Dépôt — sauver les 5 commits orphelins et créer le remote GitHub | P0 — CRITIQUE | 30 min | Fait |
| [FREE-002](FREE-002.md) | Jalon v0 — clôturer les 4 tickets restants et figer un périmètre démontrable | P0 | 14 h | À faire |
| [FREE-003](FREE-003.md) | Dépôt — README public, captures d'écran et licence | P1 | 2 h | À faire |

Ordre de traitement : **FREE-001**, puis **TS-022 → TS-026 → TS-025 → BUG-002**, puis **FREE-003**.
Hors v0 : déploiement cloud, TS-021 (fingerprinting), TS-024 (CNAME-cloaking).
Bugs bloquants ajoutés le 2026-12-11 : **BUG-003, BUG-004, BUG-005, BUG-006, BUG-009**.

## Tickets produit

| ID | Titre | Module | Checklist | Priorité | Statut |
|---|---|---|---|---|---|
| [TS-020](TS-020.md) | Plugin — Détection via localStorage et cookies first-party | Plugin / Background | — | P1 | Fait |
| [TS-026](TS-026.md) | Plugin — Afficher les trackers avec un nom lisible, une catégorie et une description | Plugin / Vues + Background | — | P0 — CRITIQUE | À faire |
| [TS-022](TS-022.md) | Plugin — Détection cookies tiers dans headers réseau | Plugin / Background | — | P1 | À faire |
| [TS-025](TS-025.md) | Plugin — Enrichir les détections PII avec un contexte lisible | Plugin / Background | — | P1 | À faire |
| [TS-027](TS-027.md) | Plugin — Ranger les données du popup selon le destinataire | Plugin / Vues | — | P1 | À faire |
| [TS-028](TS-028.md) | Plugin — Rendre l'écran Alertes accessible et le remplir | Plugin / Vues + Background | — | P1 | À faire |
| [TS-021](TS-021.md) | Cadrage — Détection de fingerprinting navigateur | Plugin / Background | — | P2 | Cadrage requis |
| [TS-024](TS-024.md) | Cadrage — Détection des trackers CNAME-cloakés | Plugin / Background | — | P2 | Cadrage requis |
| [TS-001](TS-001.md) | API NestJS — PrismaService (connexion PostgreSQL) | API NestJS | 8.6 | P0 | Fait |
| [TS-004](TS-004.md) | API NestJS — Module Events + câblage AppModule | API NestJS | 8.4, 8.1 | P0 | Fait |
| [TS-007](TS-007.md) | Plugin — Vue Trackers Live (LiveFeed) | Plugin / Vues | 3.2 | P0 | Fait |
| [TS-008](TS-008.md) | Plugin — Vue Carte des Flux (FluxView) | Plugin / Vues | 3.3 | P0 | Fait |
| [TS-012](TS-012.md) | tracker-lists — Compilation EasyList / Disconnect / EasyPrivacy | tracker-lists | 11.2, 11.3, 11.4, 11.5 | P0 | Fait |
| [TS-014](TS-014.md) | Plugin — Compléter les tests du détecteur PII (≥5 cas) | Plugin / Tests | 7.1 | P0 | Fait |
| [TS-015](TS-015.md) | API NestJS — Tests HTTP controllers (Supertest + SWC) | API NestJS | — | P0 | Fait |
| [TS-017](TS-017.md) | Plugin — Base de connaissance paramètres URL trackers connus | Plugin / Background | — | P0 | Fait |
| [TS-018](TS-018.md) | Plugin — Détection certaine via formulaires (content script) | Plugin / Content Script | — | P0 | Fait |
| [TS-002](TS-002.md) | API NestJS — Module Auth (JWT) | API NestJS | 8.2 | P1 | Fait |
| [TS-003](TS-003.md) | API NestJS — Module Users (inscription / profil) | API NestJS | 8.3 | P1 | Fait |
| [TS-005](TS-005.md) | API NestJS — Module Sync (accès historique cloud) | API NestJS | 8.5 | P1 | Fait |
| [TS-006](TS-006.md) | Analyzer FastAPI — Route rapport d'audit (HTML) | Analyzer FastAPI | 9.4 | P1 | Fait |
| [TS-009](TS-009.md) | Plugin — Vue Alertes (AlertsView) | Plugin / Vues | 3.4 | P1 | Fait |
| [TS-010](TS-010.md) | Plugin — Vue Rapport d'audit (ReportView) | Plugin / Vues | 3.5 | P1 | Fait |
| [TS-011](TS-011.md) | Plugin — Vue Paramètres (SettingsView) | Plugin / Vues | 3.6 | P1 | Fait |
| [TS-016](TS-016.md) | Plugin — Dédupliquer les détections PII dans le popup | Plugin / Vues + Stores | — | P1 | Fait |
| [TS-019](TS-019.md) | Plugin — Affinage regex PII (réduire faux positifs) | Plugin / Background | — | P1 | Fait |
| [TS-023](TS-023.md) | Plugin — Conformité visuelle popup aux specs design | Plugin / Vues | — | P1 | Fait |
| [TS-013](TS-013.md) | CI/CD — Pipeline de déploiement automatique | Infrastructure & CI/CD | 12.3 | P2 | Fait |

## Bugs détectés

| ID | Description | Anomalie | Priorité | Statut | Détecté le |
|---|---|---|---|---|---|
| [BUG-001](BUG-001.md) | shared-types — PiiDetection manque certainty/source/label/description | CHECK 2 — typecheck plugin | P1 | Corrigé | 2026-04-03 |
| [BUG-002](BUG-002.md) | API — Auth controller manquant (pas de POST /auth/login) | C1 — Route /auth/login absente | P1 | À corriger | 2026-04-03 |
| [BUG-003](BUG-003.md) | Le popup affiche toujours la note A et le score 100 | Audit | P0 | Corrigé | 2026-12-10 |
| [BUG-004](BUG-004.md) | Les cookies tiers ne sont jamais détectés | Audit | P1 | À corriger | 2026-12-10 |
| [BUG-005](BUG-005.md) | Aucune notification ne s'affiche | Audit | P1 | Corrigé | 2026-12-10 |
| [BUG-006](BUG-006.md) | La CI échoue sur GitHub | Audit | P1 | À corriger | 2026-12-10 |
| [BUG-007](BUG-007.md) | Cookies et destinations ignorés dans le score | Audit | P2 | À corriger | 2026-12-10 |
| [BUG-008](BUG-008.md) | La synchronisation n'envoie pas de jeton | Audit | P2 | À corriger | 2026-12-10 |
| [BUG-009](BUG-009.md) | La note reste A malgré une donnée personnelle transmise | Essai Chrome | P0 | Corrigé | 2026-12-11 |
| [BUG-010](BUG-010.md) | Le popup charge des polices depuis Google | Test e2e | P1 | À corriger | 2026-12-11 |
| [BUG-011](BUG-011.md) | La détection par formulaire n'est pas branchée | BUG-005 | P2 | À corriger | 2026-12-11 |
| [BUG-012](BUG-012.md) | Notification : le clic ne fait rien et les titres sont mal accordés | BUG-005 | P2 | À corriger | 2026-12-11 |
| [BUG-013](BUG-013.md) | Les notifications ne respectent pas la règle d'alerte | Cadrage US-02 | P1 | À corriger | 2026-12-11 |
| [BUG-014](BUG-014.md) | Les écrans Trackers live et Paramètres sont inaccessibles | Cadrage US-02 | P1 | À corriger | 2026-12-11 |
