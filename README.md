# Épargne à Deux 🐖

Application web/PWA pour suivre l'épargne commune d'un couple, en toute transparence.
Devise **FCFA**, interface **en français**, orientée mobile.

Chaque épargne déclarée par l'un doit être **validée par l'autre** avant d'être
comptabilisée. Rappel quotidien avant 18h et relance des épargnes non validées après 24h.

## Stack (conforme au cahier des charges)

- **Next.js 16** (App Router, Server Actions) + **React 19**
- **PostgreSQL** + **Prisma 7** (driver adapter `@prisma/adapter-pg`)
- **NextAuth v5** (Auth.js) — identifiants email / mot de passe, session JWT
- **Tailwind CSS v4**
- **web-push** (notifications PWA) + **email** optionnel (Resend)
- PWA installable (manifest + service worker)

> PostgreSQL est fourni **sans Docker ni droits root** via `embedded-postgres`
> (un vrai PostgreSQL 18 portable, données dans `prisma/.pgdata`).

## Démarrage

```bash
npm install

# 1) Démarrer la base PostgreSQL locale (laisser ce terminal ouvert)
npm run db

# 2) Dans un autre terminal : appliquer les migrations + données de démo
npm run db:deploy      # ou : npm run db:migrate (dev)
npm run seed

# 3) Lancer l'application
npm run dev            # http://localhost:3000
```

### Comptes de démonstration (après `npm run seed`)

| Rôle     | Email                 | Mot de passe  |
| -------- | --------------------- | ------------- |
| Vous     | `franck@example.com`  | `password123` |
| Conjoint | `monique@example.com` | `password123` |

## Fonctionnement des comptes (liaison « couple »)

- À l'inscription **sans code**, un nouveau couple est créé et un **code d'invitation**
  est généré (visible sur la page _Notre couple_).
- Le/la partenaire s'inscrit en **saisissant ce code** pour rejoindre le même couple.
- Un couple contient au maximum deux membres, aux rôles symétriques.

## Pages

- **/login**, **/register** — authentification
- **/dashboard** — solde total (FCFA), répartition par personne, graphique d'évolution,
  épargnes en attente
- **/declarer** — « J'ai épargné » (montant + note) → statut _en attente_
- **/valider** — validation croisée : _Confirmer_ ou _Signaler un problème_
  (on ne peut pas valider sa propre épargne)
- **/historique** — journal horodaté et non modifiable de toutes les actions
- **/couple** — code d'invitation à partager

## Tâche planifiée (rappel 18h / relance 24h)

Route protégée : `GET /api/cron/reminder` avec l'en-tête
`Authorization: Bearer $CRON_SECRET` (voir `.env.local`).

À déclencher chaque jour à 18h (heure du Cameroun, WAT). Exemples :

```bash
# cron système (crontab -e) — tous les jours à 18h00
0 18 * * * curl -s -H "Authorization: Bearer $CRON_SECRET" https://mon-app/api/cron/reminder

# ou en local pour tester
curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/reminder
```

La logique : si aucune épargne n'a été déclarée aujourd'hui → rappel aux deux membres ;
toute épargne en attente depuis plus de 24h → relance de la personne qui doit valider.
Les envois sont **idempotents** (pas de doublon dans la journée / par épargne).

## Notifications

- **Push (PWA)** : activées via le bouton « 🔔 Activer les rappels ». Les clés VAPID
  sont dans `.env.local` (régénérables avec `web-push`).
- **Email** (optionnel) : renseigner `RESEND_API_KEY` dans `.env.local`.
  Sans clé, l'email est simplement ignoré (mode push-only).

## Variables d'environnement (`.env.local`)

| Variable                        | Rôle                                             |
| ------------------------------- | ------------------------------------------------ |
| `DATABASE_URL`                  | Connexion PostgreSQL (aussi dans `.env`)         |
| `AUTH_SECRET`                   | Secret NextAuth                                  |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`  | Clé publique Web Push                            |
| `VAPID_PRIVATE_KEY`             | Clé privée Web Push                              |
| `CRON_SECRET`                   | Protège la route de rappel                       |
| `RESEND_API_KEY`                | (Optionnel) envoi d'emails                       |

## Scripts npm

| Commande            | Effet                                            |
| ------------------- | ------------------------------------------------ |
| `npm run db`        | Démarre PostgreSQL embarqué (port 5433)          |
| `npm run db:migrate`| Crée/applique une migration (dev)                |
| `npm run db:deploy` | Applique les migrations existantes               |
| `npm run seed`      | Insère les données de démonstration              |
| `npm run db:reset`  | Remet les données à zéro (voir ci-dessous)       |
| `npm run db:studio` | Ouvre Prisma Studio                              |
| `npm run dev`       | Serveur de développement                         |
| `npm run build`     | Build de production                              |

## Remise à zéro des données (avant production)

Pour repartir d'une base vierge (sans les données de démonstration) :

```bash
# Vide TOUT (comptes + épargnes) → base vierge, prête pour la production
npm run db:reset -- --yes

# Variante : garde les comptes/couples, ne remet à zéro que l'épargne
npm run db:reset -- --yes --keep-users
```

Sans `--yes`, le script n'exécute rien (garde-fou anti-suppression accidentelle).
⚠️ L'opération est **irréversible** — pensez à sauvegarder si besoin. En production,
la commande s'applique à la base pointée par `DATABASE_URL`.

## Passer à un PostgreSQL hébergé (prod)

Remplacer `DATABASE_URL` par l'URL de votre base (Neon, Supabase, Railway…),
`npm run db:deploy`, puis déployer. Le code ne dépend pas de la base embarquée.

Séquence type de mise en production :

```bash
# DATABASE_URL pointant vers la base de prod :
npm run db:deploy          # applique les migrations
npm run db:reset -- --yes  # part sur une base vierge (aucune donnée de démo)
```
