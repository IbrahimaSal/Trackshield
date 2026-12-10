# ADR-004 : Score RGPD calculé uniquement par FastAPI

- **Statut :** Accepté (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Décisions liées :** ADR-001

## Contexte

Le score est affiché par le plugin et conservé par l'API. Deux implémentations finiraient par diverger.

## Décision

L'analyseur est la seule source du score (`apps/analyzer/src/domain/rgpd_scorer.py`). Ni NestJS ni le plugin ne le
recalculent.

- Pondération : trackers 30 %, données personnelles 35 %, cookies 20 %, destinations 15 %.
- Notes : A à partir de 90, B à partir de 75, C à partir de 55, D à partir de 35, F en dessous.

## Conséquences

- **Positives :** une seule règle à faire évoluer et à tester.
- **Négatives :** pas de score quand l'analyseur est injoignable.

## État dans le code

- `setScore` n'est jamais appelé : le popup affiche toujours la note A et le score 100
  (`apps/plugin/src/popup/views/PopupMain.tsx:19`).
- Le plugin envoie `cookie_count: 0` et `non_eu_destination_ratio: 0` : 35 % de la pondération n'est jamais évalué.
- Le test `test_score_d_moderate` échoue en CI.

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, section 1.2.
