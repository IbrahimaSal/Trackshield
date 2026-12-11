# Registre de dette architecturale : Trackshield

> Écarts de structure et compromis : cela fonctionne, mais coûtera plus tard. Un [ADR](./adr/README.md) explique un
> choix ; ce registre suit ce qu'il coûte.
> Ce qui ne marche pas est un bug (`tickets/BUG-XXX.md`). Les raccourcis dans le code et l'outillage vont dans la
> [dette technique](../DETTE_TECHNIQUE.md).

| ID | Titre | Constat / preuve | ADR | Impact | Remédiation | Priorité | Statut |
|---|---|---|---|---|---|---|---|
| DA-001 | Le popup appelle l'analyseur sans passer par l'API | `ReportView.tsx:65` ; l'API n'appelle jamais FastAPI | [001](./adr/ADR-001-deux-services-nestjs-et-fastapi.md) | Architecture différente de celle décrite ; analyseur à exposer en production | Acter par un nouvel ADR, ou passer par l'API | Moyenne | Résolu (ADR-010) |
| DA-002 | Contrat entre plugin et analyseur écrit à la main | `report.dto.ts` et `score-client.ts` recopient les schémas Python ; seul `/report` a un contrat testé des deux côtés (`contracts/report.json`, BUG-015) | [002](./adr/ADR-002-monorepo-et-types-partages.md) | Un champ de `/score` renommé n'est détecté qu'en end to end, hors CI | Générer les types depuis le schéma OpenAPI, ou tester aussi le contrat de `/score` | Moyenne | Ouvert |
| DA-003 | Schéma de base décrit deux fois | `flyway/sql/` et `apps/api/prisma/schema.prisma` | [007](./adr/ADR-007-migrations-flyway-et-client-prisma.md) | Une colonne oubliée n'apparaît qu'à l'exécution | Comparer les deux en CI | Faible | Ouvert |
| DA-004 | Découplage et résilience prévus mais absents | Pas de coupe-circuit, de bus d'événements, de type `Result` ni de couche applicative | [001](./adr/ADR-001-deux-services-nestjs-et-fastapi.md), [006](./adr/ADR-006-api-en-couches-ports-et-adapters.md) | Les specs décrivent un système qui n'existe pas | Mettre les specs à jour, ou implémenter quand le besoin apparaît | Faible | Ouvert |
| DA-005 | Analyseur appelé sans authentification | Le popup appelle FastAPI directement et `apps/analyzer/src/main.py` n'a aucun contrôle d'accès | [010](./adr/ADR-010-popup-appelle-directement-fastapi.md) | Une fois déployé, n'importe qui pourra l'utiliser | Authentification ou limite de débit avant tout déploiement | Moyenne | Ouvert |

Une entrée est résolue quand le constat n'est plus vrai, vérifié dans le code.
