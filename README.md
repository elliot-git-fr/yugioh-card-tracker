# Yu-Gi-Oh! Card Tracker

Application de gestion de collection Yu-Gi-Oh! — Next.js (App Router), Supabase (Auth/Postgres/RLS), Drizzle ORM.

Phase 1 (MVP sécurisé) : authentification + MFA, RLS sur toutes les tables, synchronisation quotidienne de la base YGOPRODeck, collection (recherche/filtres/tri/ajout manuel), dashboard. Voir la roadmap en fin de document pour les phases suivantes.

## 1. Prérequis

- Node.js 20+, [pnpm](https://pnpm.io) (`corepack enable`)
- Un compte [Supabase](https://supabase.com) (gratuit pour démarrer)
- Un compte [Upstash](https://console.upstash.com) (Redis, gratuit pour démarrer) — rate limiting
- Un compte Vercel avec un plan supportant **Vercel Cron** (Pro ou supérieur) pour la synchronisation quotidienne

## 2. Créer le projet Supabase

1. Créez un nouveau projet sur [supabase.com](https://supabase.com/dashboard).
2. Récupérez dans **Project Settings > API** : `Project URL` et `anon public key` → `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Récupérez aussi la `service_role key` (secrète) → `SUPABASE_SERVICE_ROLE_KEY`.
3. Dans **Project Settings > Database > Connection string**, copiez la chaîne du **Transaction pooler** (port 6543) → `DATABASE_URL`.
4. Copiez `.env.example` vers `.env.local` et remplissez ces valeurs.

### Auth : sécurité et emails

Dans **Authentication**:

- **Policies** : activez "Leaked password protection" et un minimum de longueur de mot de passe (12+, déjà appliqué côté serveur par Zod).
- **URL Configuration** : renseignez le `Site URL` (ex. `https://votre-domaine.com`, ou `http://localhost:3000` en dev) et ajoutez dans **Redirect URLs** : `http://localhost:3000/auth/confirm` et `https://votre-domaine.com/auth/confirm`.
- **Email Templates** : le flux d'auth de cette app utilise le pattern `token_hash` (compatible SSR / App Router), pas le lien de confirmation par défaut. Éditez les templates :
  - **Confirm signup** → lien : `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
  - **Reset Password** → lien : `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
- **MFA** : le TOTP est activé par défaut sur les projets Supabase récents (Authentication > MFA). Vérifiez qu'il est actif.

## 3. Appliquer le schéma de base de données

```bash
pnpm install
pnpm db:push   # applique lib/db/schema/* + drizzle/0001_enable_rls_policies.sql sur votre projet Supabase
```

`pnpm db:push` utilise `DATABASE_URL`. Pour un déploiement piloté par migrations versionnées, utilisez `pnpm db:generate` puis `pnpm db:migrate` à la place.

Cela crée toutes les tables, active RLS partout, ajoute les policies (un utilisateur ne voit que ses propres données ; les tables globales `cards`/`card_prints`/`sets`/`products`/`product_cards`/`price_snapshots` sont en lecture seule pour les utilisateurs authentifiés, écriture réservée au service role), et installe le trigger qui crée automatiquement un `profiles` à l'inscription.

### Passer un compte en admin

Le déclenchement manuel de la synchronisation (`/api/admin/sync`) nécessite `profiles.is_admin = true`. Après avoir créé votre compte via l'app, dans le **SQL Editor** de Supabase :

```sql
update public.profiles set is_admin = true where email = 'vous@example.com';
```

## 4. Upstash Redis (rate limiting)

Créez une base Redis sur [console.upstash.com](https://console.upstash.com), copiez `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` dans `.env.local`.

## 5. Lancer en local

```bash
pnpm dev
```

Ouvrez [http://localhost:3000](http://localhost:3000). Créez un compte, activez le MFA depuis **Paramètres > Sécurité**.

La collection sera vide tant qu'aucune synchronisation YGOPRODeck n'a eu lieu. En local, déclenchez-la manuellement (une fois votre compte passé en admin) :

```bash
curl -X POST http://localhost:3000/api/admin/sync -H "Cookie: <copiez vos cookies de session depuis le navigateur>"
```

Ou plus simplement, ajoutez un bouton temporaire / utilisez un client REST authentifié. En production, le cron Vercel s'en charge quotidiennement.

## 6. Déploiement sur Vercel

1. Poussez ce repo sur GitHub, importez-le sur [vercel.com/new](https://vercel.com/new).
2. Renseignez toutes les variables de `.env.example` dans **Project Settings > Environment Variables** (jamais de secret dans le code).
3. `vercel.json` déclare déjà le cron quotidien vers `/api/cron/sync-ygoprodeck` (06:00 UTC) — nécessite un plan Vercel supportant Cron Jobs.
4. Après le premier déploiement, appliquez le schéma sur la base Supabase de production (`pnpm db:push` avec le `DATABASE_URL` de prod) si ce n'est pas déjà fait.

### Miroir des images de cartes

Pour éviter de hotlinker massivement `images.ygoprodeck.com`, le job de sync copie les images dans un bucket Supabase Storage (`card-images`, créé automatiquement au premier run) par lots de 200 à chaque exécution. Le backfill initial (~14 000 cartes) s'étale donc sur plusieurs jours de cron (ou déclenchez `/api/admin/sync` plusieurs fois pour accélérer). Tant qu'une carte n'est pas encore mirrorée, l'app affiche temporairement l'image source YGOPRODeck.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · TanStack Query · TanStack Table · Zustand · Supabase (Auth, Postgres, RLS, Storage) · Drizzle ORM · Upstash Redis · Zod · Vercel Cron

## Scripts

```bash
pnpm dev          # serveur de dev
pnpm build        # build production
pnpm lint         # eslint
pnpm typecheck    # tsc --noEmit
pnpm db:generate  # génère une migration à partir du schéma Drizzle
pnpm db:push      # applique le schéma directement (dev)
pnpm db:migrate   # applique les migrations versionnées (prod)
pnpm db:studio    # explorateur de base Drizzle Studio
```

## Modèle de sécurité

- RLS activé sur **toutes** les tables. Un utilisateur ne peut lire/modifier que ses propres lignes (`user_collection`, `user_products`, `market_watch`, `audit_logs`, `profiles`). Les tables de référence globales (`cards`, `card_prints`, `sets`, `products`, `product_cards`, `price_snapshots`) sont en lecture seule pour tout utilisateur authentifié ; seul le service role (utilisé par le job de sync) peut y écrire.
- Le serveur applicatif interroge la base via Drizzle sur une connexion Postgres privilégiée (le pooler Supabase) — **cette connexion contourne RLS par défaut**. `lib/db/with-rls.ts` encapsule chaque requête touchant des données utilisateur dans une transaction qui bascule sur le rôle `authenticated` et pose le claim JWT attendu par `auth.uid()`, afin que RLS soit réellement appliqué même via Drizzle (défense en profondeur, pas seulement des filtres applicatifs).
- Auth : email + mot de passe (politique 12+ caractères, majuscule/minuscule/chiffre/symbole), MFA TOTP, sessions httpOnly/secure via `@supabase/ssr`, rate limiting (Upstash) sur login/register/reset/MFA, messages d'erreur génériques (pas d'énumération de comptes), logs d'audit (connexion, échec de connexion, ajout/suppression de carte, sync, suppression de compte) écrits exclusivement via le service role.
- Toute validation se fait côté serveur avec Zod (Server Actions), jamais côté client uniquement.

## Roadmap

- **Phase 1 (ce dépôt)** : auth + MFA, RLS, sync YGOPRODeck, collection (vue liste), dashboard simple.
- **Phase 2** : filtres avancés, stats détaillées, progression par extension, export CSV, ajout en masse / deck complet.
- **Phase 3** : scan OCR (caméra, matching de carte, mode scan rapide).
- **Phase 4** : pages produits (booster/structure/starter deck), progression par produit, cartes manquantes.
- **Phase 5** : Market Watch (suivi de prix, historique de valeur, alertes).
