# ADR-010 : Le popup appelle directement l'analyseur FastAPI

- **Statut :** Accepté
- **Date :** 2026-12-11
- **Décideurs :** auteur du projet
- **Décisions liées :** amende ADR-001 ; ADR-004
- **Tickets :** BUG-003

## Contexte

Le popup affichait toujours la note A, faute d'appeler l'analyseur. ADR-001 prévoyait que seul NestJS appelle
FastAPI, mais l'API n'a ni routes de connexion (BUG-002) ni appel vers l'analyseur. Le rapport appelait déjà FastAPI
directement.

## Décision

Le popup appelle FastAPI directement pour le score et le rapport. NestJS reste chargé des comptes, des événements et
de la synchronisation. FastAPI reste le seul calculateur du score (ADR-004).

## Options étudiées

| Option | Bénéfices | Inconvénients | Verdict |
|---|---|---|---|
| Appel direct à FastAPI | Simple, sans compte utilisateur | Analyseur à exposer et à protéger en production | Retenu |
| Passage par l'API NestJS | Un seul service exposé | Demande l'authentification et la liaison entre les deux services | Écarté |

## Conséquences

- **Positives :** le score fonctionne sans compte et sans l'API.
- **Négatives :** une fois déployé, l'analyseur sera public alors qu'il n'a aucune authentification (DA-005).

## Conditions de réévaluation

Avant tout déploiement de l'analyseur.
