# Dette technique : Trackshield

> Raccourcis dans le code, les tests et l'outillage : cela fonctionne, mais coûtera plus tard.
> Ce qui ne marche pas est un bug (`tickets/BUG-XXX.md`). Les écarts de structure vont dans la
> [dette architecturale](./architecture/ARCHITECTURE_DEBT_REGISTER.md).

| ID | Titre | Constat / preuve | Impact | Remédiation | Priorité | Statut |
|---|---|---|---|---|---|---|
| DT-001 | Aucun lint | ESLint n'est ni installé ni configuré ; l'étape `lint` a été retirée de `ci.yml` (BUG-006) | Erreurs courantes jamais détectées | Installer et configurer ESLint, ou retirer l'étape | Moyenne | Ouvert |
| DT-002 | Mise à jour des listes de trackers inachevée | `ListsUpdater` jamais appelé, route `/api/tracker-lists/latest` inexistante, permission `alarms` absente | Code mort qui laisse croire que les listes se mettent à jour | Terminer ou retirer | Faible | Ouvert |
| DT-003 | Deux fichiers `V1__init_schema.sql` différents | `flyway/sql/` et `apps/api/flyway/sql/` | Risque de modifier le mauvais | Supprimer `apps/api/flyway/` après vérification | Faible | Ouvert |
| DT-004 | Dépendance inutilisée | `eventemitter2` dans `apps/api/package.json`, jamais importée | Dépendance à maintenir pour rien | La retirer | Faible | Ouvert |
| DT-005 | Schéma de stockage jamais utilisé | `apps/plugin/src/storage/schemas.ts` n'est importé nulle part et recopie les types partagés | À tenir à jour à la main sans que rien ne le vérifie | Le retirer, ou l'utiliser à la lecture du stockage | Faible | Ouvert |
| DT-006 | Secret JWT de repli | `apps/api/src/auth/jwt-secret.ts` utilise `changeme` si `JWT_SECRET` est absent | Un déploiement sans la variable accepterait des jetons forgés par n'importe qui | Refuser de démarrer sans `JWT_SECRET` hors développement | Haute | Ouvert |
| DT-007 | Pas de renouvellement du jeton | Aucune route de rafraîchissement, alors que `.env.example` fixe `JWT_EXPIRES_IN=15m`, désormais appliqué | Il faut se reconnecter toutes les 15 minutes | Ajouter la route, ou allonger la durée en attendant | Moyenne | Ouvert |
| DT-008 | Choix sur les cookies reconnu à son seul nom | `NOT_IDENTIFIERS` (`known-storage-keys.ts`) ne contient que les noms relevés sur `lemonde.fr` (BUG-029) | Un bandeau qui range le choix sous un autre nom le ferait compter comme identifiant | Relever les noms sur d'autres sites, ou reconnaître le format de la valeur | Moyenne | Ouvert |

## À investiguer

| Sujet | Pourquoi c'est plausible | Comment vérifier |
|---|---|---|
| D'autres fonctions non branchées | L'audit repose sur le code et les tests, pas sur un essai dans Chrome | Charger `apps/plugin/dist` et naviguer sur un site d'actualité |
| Détections perdues quand le service worker s'arrête | L'état par onglet est gardé en mémoire (`badge-manager.ts`) et Chrome arrête les service workers inactifs | Laisser un onglet inactif quelques minutes, puis ouvrir le popup |
| Popup figé sur un onglet resté longtemps ouvert | `badge-manager.ts` ajoute chaque détection sans dédoublonner et réécrit tout dans `chrome.storage.local`, dont la taille est limitée | Laisser ouvert un site très bavard, puis surveiller les erreurs du service worker et le popup |
| Identifiants stockés oubliés après une navigation interne | `index.ts` vide les valeurs de l'onglet au statut `loading`, et le content script ne les envoie qu'au chargement de la page | Sur un site à page unique, cliquer un lien interne et vérifier que l'identifiant est encore détecté |

Une entrée est résolue quand le constat n'est plus vrai, vérifié dans le code.
