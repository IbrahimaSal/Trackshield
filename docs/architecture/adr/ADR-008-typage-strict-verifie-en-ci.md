# ADR-008 : Typage strict vérifié en CI, TypeScript et Python

- **Statut :** Proposé (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Décisions liées :** ADR-002

## Contexte

Les spécifications posent le typage strict comme règle non négociable sur tout le code.

Motivation **à confirmer** : éviter qu'une erreur de type fasse manquer ou exposer une donnée personnelle ?

## Décision

- TypeScript : `strict`, `noUncheckedIndexedAccess` et `exactOptionalPropertyTypes` dans `tsconfig.base.json`,
  hérité par tous les packages. `any` est interdit.
- Python : `mypy` en mode strict.
- Les deux vérifications tournent en CI.

## Conséquences

- **Positives :** les erreurs de contrat apparaissent avant l'exécution.
- **Négatives :** plus de code de garde, notamment pour les accès par index.

## État dans le code

La CI est en échec depuis le 2026-11-12 (typecheck de l'API et un test Python) : la vérification ne protège plus rien
tant qu'elle n'est pas réparée.

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, section 2.3 ; `.github/workflows/ci.yml`.
