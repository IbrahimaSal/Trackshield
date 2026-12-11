# Trackshield

**Un témoin transparent de votre navigation.** Cette extension Chrome montre, pour chaque site visité, qui vous suit,
quelles données personnelles partent vers qui, et donne au site une note RGPD de A à F.

<img src="docs/screenshots/popup.png" width="340" alt="Popup Trackshield : note C, une adresse e-mail et un numéro de téléphone masqués envoyés à Facebook Pixel">

Ici, une boutique (fictive) envoie à Facebook l'adresse e-mail et le numéro de téléphone d'une cliente. Les valeurs
sont toujours masquées : en clair, elles ne quittent jamais l'extension.

| Qui reçoit quoi, et pourquoi | Le rapport d'audit |
|---|---|
| <img src="docs/screenshots/flux.png" width="340" alt="Vue des flux : chaque tracker avec son nom, sa catégorie et son rôle"> | <img src="docs/screenshots/rapport.png" width="340" alt="Rapport d'audit : note C, 74 sur 100, recommandations"> |

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│  Extension Chrome (Manifest V3)                          │
│  service worker : détecte les trackers et les données,   │
│                   masque les valeurs                     │
│  popup React    : flux, note, rapport                    │
└──────────┬───────────────────────────────┬───────────────┘
           │ note et rapport               │ synchronisation sur consentement
           ▼                               ▼ (pas encore opérationnelle)
┌──────────────────────┐        ┌──────────────────────┐      ┌────────────┐
│  Analyseur FastAPI   │        │  API NestJS          │─────►│ PostgreSQL │
│  seul à noter        │        │  comptes, événements │      └────────────┘
└──────────────────────┘        └──────────────────────┘
```

## Stack

| Composant | Technologies |
|---|---|
| Extension | Manifest V3, TypeScript, React, Zustand, Tailwind, Vite |
| API | NestJS, Prisma, JWT |
| Analyseur | FastAPI, Pydantic, Python 3.12 |
| Données | PostgreSQL 15, migrations Flyway (Redis est prévu, pas encore utilisé) |
| Outillage | Monorepo pnpm et Turborepo, Vitest, pytest, Playwright |

## Trois décisions d'ingénierie

**Deux services backend** ([ADR-001](docs/architecture/adr/ADR-001-deux-services-nestjs-et-fastapi.md)).
Le métier (comptes, synchronisation) et l'analyse n'ont pas les mêmes besoins, et l'analyse doit pouvoir évoluer vers
du machine learning en Python. Écartés : un monolithe NestJS, sans Python pour ce besoin, et des microservices avec
Kafka, surdimensionnés pour une personne.

**Un seul endroit calcule la note** ([ADR-004](docs/architecture/adr/ADR-004-score-rgpd-calcule-par-fastapi.md)).
Écarté : la recalculer aussi dans l'extension ou dans l'API, car deux implémentations finissent par diverger.
Contrepartie : pas de note quand l'analyseur est injoignable, et l'extension le dit au lieu d'afficher A.

**L'extension appelle directement l'analyseur**
([ADR-010](docs/architecture/adr/ADR-010-popup-appelle-directement-fastapi.md)).
La note fonctionne ainsi sans compte. Écarté : passer par l'API NestJS, qui aurait imposé une authentification et une
liaison entre les deux services. Contrepartie : l'analyseur devra être protégé avant tout déploiement.

## Lancer en local

Prérequis : Node 20 ou plus, pnpm, Python 3.12, Chrome.

```bash
git clone https://github.com/IbrahimaSal/Trackshield.git
cd Trackshield
pnpm install
pnpm turbo build --filter=@trackshield/plugin

python3 -m venv apps/analyzer/.venv
apps/analyzer/.venv/bin/pip install -e "apps/analyzer[dev]"
(cd apps/analyzer && .venv/bin/uvicorn src.main:app --port 8000)
```

Puis dans Chrome : ouvrir `chrome://extensions`, activer le mode développeur, cliquer sur « Charger l'extension non
empaquetée » et choisir `apps/plugin/dist`.

L'API est facultative (comptes). Elle demande en plus Docker et Flyway :

```bash
cp .env.example .env.local
docker compose up -d --wait postgres
pnpm db:migrate
pnpm db:generate
pnpm turbo build --filter=@trackshield/api
(cd apps/api && node dist/main.js)
```

## Tests

```bash
pnpm db:generate
pnpm turbo typecheck test
apps/analyzer/.venv/bin/mypy apps/analyzer/src
apps/analyzer/.venv/bin/pytest apps/analyzer/src/tests

pnpm exec playwright install chromium
pnpm test:e2e        # l'extension réelle dans Chromium
pnpm test:e2e:api    # l'API réelle, base démarrée et migrée
```

## État du projet

Version 0.1, fonctionnelle en local.

**Ce qui marche**

- Trackers détectés, les plus courants nommés en clair avec leur catégorie et leur rôle.
- E-mail, téléphone, localisation et identifiants publicitaires détectés et masqués.
- Chaque donnée est nommée en français, rangée selon qui la reçoit, et détaillée au clic.
- Note RGPD, identique dans le popup et dans le rapport téléchargeable.
- Notification quand une donnée part.
- API : inscription et connexion.

**Limites connues**

- Le site visité est parfois compté comme tracker ([BUG-023](tickets/BUG-023.md)).
- Les données envoyées au site visité lui-même font baisser sa note ([BUG-020](tickets/BUG-020.md)).
- Certaines chaînes aléatoires sont prises pour des adresses e-mail ([BUG-027](tickets/BUG-027.md)).
- Les notifications sont trop nombreuses sur un site chargé en publicité ([BUG-013](tickets/BUG-013.md)).
- Une date gardée par un site peut être prise pour un identifiant publicitaire ([BUG-031](tickets/BUG-031.md)).
- Le popup et le rapport donnent la même note, mais pas le même nombre de données ([BUG-032](tickets/BUG-032.md)).
- Les écrans Alertes ([TS-028](tickets/TS-028.md)), Trackers live et Paramètres ([BUG-014](tickets/BUG-014.md)) ne sont
  pas encore accessibles.
- Sur un site chargé en publicité, les données et les trackers nommés sont noyés dans la liste
  ([BUG-035](tickets/BUG-035.md)).
- Chrome peut afficher un bouton « Erreurs » sur l'extension, sans effet sur le popup ([BUG-030](tickets/BUG-030.md)).
- Les cookies et le pays des serveurs ne pèsent pas encore dans la note ([BUG-007](tickets/BUG-007.md)).
- La synchronisation vers l'API ne fonctionne pas encore ([BUG-008](tickets/BUG-008.md)).

**Pas encore fait**

- Déploiement cloud : cadré dans [DEPLOIEMENT.md](DEPLOIEMENT.md), non réalisé.
- Détection du fingerprinting ([TS-021](tickets/TS-021.md)) et des trackers cachés derrière un CNAME
  ([TS-024](tickets/TS-024.md)) : en cadrage.

## En chiffres

- 68 tickets suivis dans [`tickets/`](tickets/INDEX.md).
- 42 fichiers de tests, dont 10 de bout en bout.
- TypeScript en mode strict et `mypy --strict`, vérifiés en CI.

## Licence

[MIT](LICENSE).
