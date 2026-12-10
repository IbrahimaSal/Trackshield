# ADR-009 : Hébergement sur des offres gratuites ou peu coûteuses

- **Statut :** Accepté (rétroactif)
- **Date :** 2026-03-30 (rédigé le 2026-12-10)
- **Décisions liées :** ADR-001
- **Tickets :** TS-013, FREE-002

## Contexte

Budget visé d'environ 5 € par mois.

## Décision

| Composant | Hébergeur | Coût mensuel |
|---|---|---|
| API NestJS | Vercel (serverless) | 0 € |
| Analyseur FastAPI | Railway | environ 5 € |
| PostgreSQL | Supabase | 0 € |
| Redis | Upstash | 0 € |

## Conséquences

- **Positives :** coût presque nul tant que le trafic reste faible.
- **Négatives :** quotas des offres gratuites (500 Mo de base, 10 000 requêtes Redis par jour) ; l'API serverless
  impose de passer par un pool de connexions ; quatre fournisseurs à configurer.

## État dans le code

Rien n'est déployé : le déploiement est hors du périmètre de la v0. Redis n'est pas encore utilisé par l'API.

## Références

`specs/trackshield-docs/SPECS_TECHNIQUES.md`, sections 6.4, 7.1 et 10.3 ; `DEPLOIEMENT.md` ;
`.github/workflows/deploy.yml`.
