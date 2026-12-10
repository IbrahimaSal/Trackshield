# ADR-002 : Monorepo pnpm et Turborepo, types partagés

- **Statut :** Proposé (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Décisions liées :** ADR-008

## Contexte

Le plugin et l'API échangent des événements : leurs types doivent rester alignés.

Motivation **à confirmer** : pourquoi pnpm et Turborepo plutôt que Nx ou des dépôts séparés.

## Décision

Un seul dépôt géré par pnpm workspaces et Turborepo : `apps/plugin`, `apps/api`, `apps/analyzer`,
`packages/shared-types`, `packages/tracker-lists`. Les types échangés entre plugin et API passent uniquement par
`packages/shared-types`.

## Conséquences

- **Positives :** un changement de contrat fait échouer le typecheck des deux côtés.
- **Négatives :** l'analyseur Python reste hors de ce mécanisme. La correspondance avec ses schémas est écrite à la
  main (`maskedValue` devient `masked_value` dans `ReportView.tsx`).

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, section 1.2 ; `pnpm-workspace.yaml`, `turbo.json`.
