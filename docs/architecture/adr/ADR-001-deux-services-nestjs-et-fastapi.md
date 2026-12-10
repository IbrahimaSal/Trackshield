# ADR-001 : Deux services backend, API NestJS et analyseur FastAPI

- **Statut :** Accepté (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Décisions liées :** ADR-004, ADR-006, ADR-009 ; amendé par ADR-010

## Contexte

Projet mené par un développeur seul, avec un budget d'infrastructure d'environ 5 € par mois. Le métier (comptes,
événements, synchronisation) et l'analyse (données personnelles, score, rapport) ont des besoins différents, et
l'analyse doit pouvoir évoluer vers un modèle de machine learning en Python.

## Décision

Deux services : NestJS porte l'API métier, FastAPI porte l'analyse. L'API appelle l'analyseur ; le plugin ne
l'appelle pas directement.

## Options étudiées

| Option | Verdict | Raison |
|---|---|---|
| Monolithe NestJS | Écarté | Pas de Python natif pour le ML, découpage ultérieur coûteux |
| Microservices complets avec Kafka | Écarté | Surdimensionné pour une personne, 30 € par mois ou plus |
| Deux services | Retenu | 2 à 3 jours de mise en place de plus qu'un monolithe ; un service d'ingestion pourra être ajouté sans refonte |

## Conséquences

- **Positives :** la détection est derrière des classes abstraites, remplaçables sans changer l'API de l'analyseur.
- **Négatives :** deux langages, deux chaînes de tests et deux déploiements à maintenir.

## État dans le code

- L'API n'appelle jamais l'analyseur ; le coupe-circuit prévu n'existe pas.
- Le popup appelle FastAPI directement (`apps/plugin/src/popup/views/ReportView.tsx:65`).

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, sections 1.1, 1.2, 2.1 et 8.2.
