# ADR-005 : Listes de trackers compilées et embarquées dans l'extension

- **Statut :** Proposé (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Décisions liées :** ADR-003
- **Tickets :** TS-012, TS-026

## Contexte

Chaque requête réseau doit être comparée à un grand nombre de domaines connus.

Motivation de l'embarquement **à confirmer** : seul le choix de la structure de recherche est justifié dans les
spécifications.

## Décision

EasyList, EasyPrivacy et Disconnect sont compilées en JSON au build, embarquées dans l'extension et chargées par le
service worker dans un arbre préfixe (trie) sur les segments de domaine.

## Conséquences

- **Positives :** recherche rapide ; aucune URL visitée n'est envoyée à un serveur pour être classée.
- **Négatives :** environ 4 Mo embarqués ; listes figées à la date du build. Le nom d'entreprise est déduit du
  domaine, donc peu lisible (objet de TS-026).

## État dans le code

La mise à jour quotidienne prévue n'est pas active : `ListsUpdater` n'est jamais appelé et la route
`/api/tracker-lists/latest` n'existe pas.

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, section 3.4 ; `packages/tracker-lists/`.
