# ADR-007 : Migrations SQL avec Flyway, accès aux données avec Prisma

- **Statut :** Accepté (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Décisions liées :** ADR-006

## Contexte

Le schéma PostgreSQL doit être versionné, et ses évolutions maîtrisées en production.

## Décision

Flyway applique les scripts SQL de `flyway/sql/`. Les scripts d'annulation de `flyway/undo/` sont exécutés à la main.
Prisma sert uniquement de client typé.

## Options étudiées

| Option | Verdict | Raison |
|---|---|---|
| Prisma Migrate | Écarté | DDL généré automatiquement, moins maîtrisé en production |
| Flyway | Retenu | SQL lisible et auditable, pas de dépendance à Node.js pour la base, annulation explicite |

## Conséquences

- **Positives :** chaque changement de base est relu en SQL.
- **Négatives :** le schéma est décrit deux fois (SQL et `schema.prisma`), à synchroniser à la main.

## État dans le code

Deux fichiers `V1__init_schema.sql` différents coexistent. `flyway/flyway.toml` utilise celui de `flyway/sql/` ;
celui de `apps/api/flyway/sql/` est un reste.

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, section 6.3 ; commit `8d8bcdb`.
