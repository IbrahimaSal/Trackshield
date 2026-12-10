# ADR-006 : API en couches avec ports et adapters

- **Statut :** Accepté (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Décisions liées :** ADR-001, ADR-007

## Contexte

La logique métier doit rester testable et indépendante de la base de données.

## Décision

Dans NestJS, les interfaces (ports) sont séparées de leurs implémentations Prisma (`infrastructure/`). Les
dépendances pointent vers le domaine. Le DDD reste tactique (entités, objets valeur, événements), sans contextes
délimités formels.

## Options étudiées

| Option | Verdict | Raison |
|---|---|---|
| DDD stratégique complet | Écarté | Trop lourd pour une personne |
| Ports et adapters, DDD tactique | Retenu | Prisma peut être remplacé sans toucher aux cas d'usage |

## Conséquences

- **Positives :** les services se testent avec des doublures, sans base.
- **Négatives :** davantage de fichiers et d'indirections pour des modules encore simples.

## État dans le code

- `users`, `events` et `sync` ont leurs dossiers `ports/` et `infrastructure/`.
- Il n'y a pas de couche applicative distincte : les services portent les cas d'usage et dépendent de NestJS.
- Le bus d'événements (EventEmitter2) et le type `Result<T, E>` prévus ne sont pas implémentés.

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, sections 2.2, 4.5 et 4.7 ; `apps/api/src/`.
