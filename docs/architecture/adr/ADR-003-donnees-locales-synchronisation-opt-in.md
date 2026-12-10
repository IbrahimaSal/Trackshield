# ADR-003 : Données locales par défaut, synchronisation sur consentement

- **Statut :** Accepté (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Tickets :** BUG-002

## Contexte

Trackshield observe des données personnelles. La protection de la vie privée dès la conception est le premier
principe des spécifications.

## Décision

- `chrome.storage.local` est le stockage par défaut.
- La synchronisation cloud est désactivée tant que l'utilisateur ne l'a pas acceptée.
- Les valeurs brutes ne quittent jamais le plugin. Seules les valeurs masquées (`j••••@gmail.com`) sont stockées.

## Conséquences

- **Positives :** l'extension fonctionne sans compte ni serveur ; une fuite de la base n'expose pas les valeurs.
- **Négatives :** pas d'historique entre appareils sans consentement ; les valeurs ne peuvent pas être réanalysées
  côté serveur.

## État dans le code

- La synchronisation vérifie bien le consentement (`sync-client.ts`).
- Elle échoue toujours : `POST /api/events` exige un jeton que le plugin n'envoie pas, et aucune route de connexion
  n'existe (BUG-002).
- La génération du rapport envoie le domaine, les trackers et les valeurs masquées à l'analyseur sur action de
  l'utilisateur, sans lien avec ce consentement.

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, sections 1.2 et 9.3 ; `apps/plugin/src/background/sync-client.ts`.
