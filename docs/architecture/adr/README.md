# Architecture Decision Records : Trackshield

Un ADR consigne une décision structurante, durable, transversale ou coûteuse à inverser : son contexte, les options,
le choix et ses conséquences. Pas d'ADR pour un détail d'implémentation local. Ce qu'une décision coûte est suivi dans
le [registre de dette architecturale](../ARCHITECTURE_DEBT_REGISTER.md).

- **Nommage :** `ADR-NNN-titre-court.md`, numéros chronologiques, jamais réutilisés. Partir de [ADR_TEMPLATE.md](./ADR_TEMPLATE.md).
- **Statuts :** `Proposé`, puis `Accepté` ou `Rejeté` ; plus tard `Déprécié` ou `Remplacé par ADR-NNN`.
- **Acceptation :** par l'auteur du projet uniquement.
- **Immutabilité :** un ADR accepté n'est pas réécrit. Si la décision change, un nouvel ADR le remplace et les deux
  se citent.
- **ADR rétroactifs (rédigés le 2026-12-10) :**
  - `Accepté (rétroactif)` : la décision et sa motivation étaient écrites dans les spécifications. La source est citée.
  - `Proposé (rétroactif)` : la décision est en place mais sa motivation n'est pas écrite ; elle reste à confirmer.
- La section **État dans le code** signale les écarts constatés le 2026-12-10 entre la décision et son application.

## Index

| ADR | Titre | Statut | Écart avec le code |
|---|---|---|---|
| [001](./ADR-001-deux-services-nestjs-et-fastapi.md) | Deux services backend : API NestJS et analyseur FastAPI | Accepté (rétroactif), amendé par 010 | Oui |
| [002](./ADR-002-monorepo-et-types-partages.md) | Monorepo pnpm et Turborepo, types partagés | Proposé (rétroactif) | Non relevé |
| [003](./ADR-003-donnees-locales-synchronisation-opt-in.md) | Données locales par défaut, synchronisation sur consentement | Accepté (rétroactif) | Oui |
| [004](./ADR-004-score-rgpd-calcule-par-fastapi.md) | Score RGPD calculé uniquement par FastAPI | Accepté (rétroactif) | Oui |
| [005](./ADR-005-listes-de-trackers-embarquees.md) | Listes de trackers compilées et embarquées dans l'extension | Proposé (rétroactif) | Oui |
| [006](./ADR-006-api-en-couches-ports-et-adapters.md) | API en couches avec ports et adapters | Accepté (rétroactif) | Oui |
| [007](./ADR-007-migrations-flyway-et-client-prisma.md) | Migrations SQL avec Flyway, accès aux données avec Prisma | Accepté (rétroactif) | Oui |
| [008](./ADR-008-typage-strict-verifie-en-ci.md) | Typage strict vérifié en CI, TypeScript et Python | Proposé (rétroactif) | Oui |
| [009](./ADR-009-hebergement-sur-offres-gratuites.md) | Hébergement sur des offres gratuites ou peu coûteuses | Accepté (rétroactif) | Non déployé |
| [010](./ADR-010-popup-appelle-directement-fastapi.md) | Le popup appelle directement l'analyseur FastAPI | Accepté | Non |

**À confirmer :** les motivations des ADR-002, 005 et 008.
