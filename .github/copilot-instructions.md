# Règles Projet AgeOnline

## Langue de collaboration (obligatoire)
- Toute communication de l'agent avec l'équipe doit être en français.
- Tous les commentaires de code ajoutés par l'agent doivent être en français.
- Toute documentation créée ou modifiée par l'agent doit être en français.
- Les messages de commit proposés par l'agent doivent être en français.

## Internationalisation de l'application
- L'application doit être internationalisée dès la conception.
- Langues minimales prises en charge: français (`fr`) et anglais (`en`).
- Aucun texte visible utilisateur ne doit rester en dur dans les composants: utiliser des clés de traduction.
- Prévoir un mécanisme de fallback: si une clé est absente dans la langue active, fallback sur `en`.
- Le format des clés doit être stable et explicite, par exemple: `auth.login.title`, `map.viewer.zoom_in`.

## Exigences de mise en oeuvre i18n
- Centraliser les ressources de traduction par locale.
- Fournir une fonction utilitaire de traduction unique (ex: `t('auth.login.title')`).
- Gérer le changement de langue à l'exécution sans recharger l'application.
- Détecter la langue par ordre de priorité:
  1. préférence utilisateur sauvegardée
  2. langue du navigateur
  3. fallback `en`
- Ajouter un sélecteur de langue accessible dans l'interface.

## Qualité et vérification
- Toute nouvelle vue doit inclure les clés FR et EN correspondantes.
- Lors d'une PR, vérifier:
  - absence de texte utilisateur en dur
  - présence des traductions FR/EN
  - fallback fonctionnel
- Si une traduction manque, ne pas bloquer le rendu: afficher la clé ou la valeur fallback de manière déterministe.

## Fonctionnement du jeu (référentiel produit)
- Le jeu est un MMORTS persistant: des milliers de joueurs évoluent en temps réel sur une carte du monde réelle découpée en provinces et en paroisses.
- Le gameplay fusionne trois piliers: gestion de village, progression politique et guerre de siège médiévale.

## Boucle de progression joueur
- Le joueur commence avec un petit domaine et doit le transformer en place forte prospère.
- La progression combine: économie, croissance de population, recherche technologique, puissance militaire et influence politique.
- Les décisions du joueur doivent avoir des effets persistants même hors ligne (monde continu).

## Développement du village
- Économie rurale: permettre la production et la collecte de bois, pierre, fer et nourriture (pommes, fromage, viande).
- Popularité: le bonheur paysan influence la vitesse de peuplement du village.
- Les leviers de popularité incluent impôts, rations alimentaires et infrastructures religieuses.
- Urbanisme: l'espace est limité, le placement des ateliers, habitations et bâtiments spécialisés doit être stratégique.

## Construction du château
- Le château dispose d'une interface de conception séparée du village.
- Défense personnalisée: placement manuel des murs, tours et corps de garde.
- Pièges défensifs: fosses de loups, douves et pots de poix inflammables.
- Les sièges sont asynchrones: le château doit résister en l'absence du joueur.

## Système de recherche
- La progression dépend d'un arbre de recherche massif et non uniquement du temps d'attente.
- Branches minimales à couvrir: industrie, militaire, agriculture, science, politique/diplomatie.
- Les points de recherche débloquent des unités (archers, chevaliers, catapultes) et des améliorations de production.

## Diplomatie et géopolitique
- Les joueurs se regroupent en Maisons nobles pour contrôler les territoires.
- Le système d'Honneur et de rangs structure la progression sociale et politique.
- La montée en grade (de Villageois à Duc ou Prince) conditionne la capacité de possession de villages.

## Direction artistique et ambiance
- Direction visuelle: 2D isométrique classique inspirée des jeux de stratégie de la fin des années 90.
- Interface: riche en menus et en statistiques détaillées, avec une exécution moderne en application web.
- Ambiance sonore: nature, ordres militaires et musique médiévale orchestrale.

## Exigences de cohérence produit
- Toute fonctionnalité gameplay doit se rattacher explicitement à au moins un pilier: économie, siège, recherche ou diplomatie.
- Toute nouvelle mécanique doit préciser son impact sur la persistance (effets en ligne et hors ligne).
- Les textes UI liés au gameplay respectent strictement les règles i18n FR/EN définies ci-dessus.

## Référentiel technique (état actuel)

## Build et test

```bash
# Stack complète (recommandé)
docker compose up --build

# Backend seul
cd backend/age_online_api
mix deps.get && mix ecto.create && mix ecto.migrate
mix run priv/repo/seeds.exs   # initialise la carte 100×100
mix run --no-halt              # démarre l'API sur :4000
mix test                       # tests (HTTP/Oban/scheduler désactivés)

# Frontend joueur
cd frontend-player && npm install && npm run dev   # :5173
npm run build                                      # validation build

# Frontend admin
cd frontend-admin && npm install && npm run dev    # :5174
npm run build
```

## Architecture du monorepo
- Trois applications:
  - `backend/age_online_api`: API Elixir (Plug + Ecto + Oban) sur Postgres.
  - `frontend-player`: application React + Vite + TypeScript (joueur, port 5173) avec rendu PixiJS.
  - `frontend-admin`: application React + Vite + TypeScript (admin, port 5174) avec Mantine v7.
- Orchestration: `docker-compose.yml` avec 5 services: `db` (Postgres 15, :5432), `redis` (Redis 7, :6379), `backend` (:4000), `frontend-player` (:5173), `frontend-admin` (:5174).
- Le backend est volontairement un socle API minimal Plug (sans Phoenix controllers/templates) pour accélérer le PoC.

## Architecture cible : scalabilité et déploiement
- Le backend est **obligatoirement stateless**: aucun état en mémoire locale entre deux requêtes. Toute donnée partagée (session, rate-limit, pub/sub) passe par Redis ou Postgres.
- En production, un **load balancer** se placera devant N instances backend. Une instance ne doit jamais supposer qu'elle traitera la prochaine requête du même client.
- Les instances backend peuvent être dédiées par rôle via la config Oban:
  - **API-only**: `start_oban: false`, `start_scheduler: false` — répond aux requêtes HTTP uniquement.
  - **Worker-only**: `start_http_server: false` — exécute les jobs Oban sans exposer de port HTTP.
- Ne jamais stocker de contexte utilisateur dans un `:ets` local ou un `GenServer` non distribué.

## Rôle de Redis
- **Rate-limiting anti-flood**: le rafraîchissement automatique côté client s'effectue toutes les 30 secondes. La règle par défaut est de **3 appels maximum par fenêtre de 30 secondes** par utilisateur. Ce quota est vérifié et compté dans Redis (clé TTL 30 s) pour fonctionner quelle que soit l'instance qui reçoit la requête.
- **WebSockets / notifications temps-réel (cible)**: Redis Pub/Sub sera le canal de diffusion inter-instances pour les événements push (ex: `attaque_imminente`, `siège_démarré`). Une instance reçoit l'événement Oban, publie sur Redis, toutes les instances abonnées propagent la notification au client WebSocket concerné.
- Toute utilisation de Redis doit rester optionnelle en test (le client Redis peut être mocké ou désactivé via config).

## Backend (Elixir) - composants en place
- Version Elixir cible: `~> 1.14`.
- Dépendances cœur:
  - `plug_cowboy`: serveur HTTP.
  - `ecto_sql` + `postgrex`: accès base de données PostgreSQL.
  - `jason`: sérialisation JSON.
  - `joken`: JWT d'authentification.
  - `pbkdf2_elixir`: hash sécurisé des mots de passe.
  - `oban`: jobs asynchrones (production, recrutement).
- Supervision applicative (`AgeOnlineApi.Application`):
  - démarre `AgeOnlineApi.Repo`.
  - démarre Oban si `:start_oban` est activé.
  - démarre Plug.Cowboy si `:start_http_server` est activé.
  - démarre `AgeOnlineApi.Scheduler` si `:start_scheduler` est activé.

## Backend - modules métier clés
- `AgeOnlineApi.Auth`: inscription (PBKDF2) + login JWT (claim `sub`) + vérification.
- `AgeOnlineApi.VillageService`: création village initial, promotion → château (pop ≥ 500), capture tuile adjacente, `update_buildings/3`, `process_progress` via `LevelService`.
- `AgeOnlineApi.CastleStore`: création/listing domaines, recrutement différé (Oban).
- `AgeOnlineApi.LevelService`: XP, niveaux, jalons. Point d'entrée: `process_progress(user_id, source_atom)`. Sources: `building_constructed`, `village_promoted`, `territory_captured`, `battle_won`, `battle_defended`, `village_liberated`, `event_completed`, `population_healed`.
- `AgeOnlineApi.ResearchService`: arbre de recherche, déverrouillage de nœuds, débit de `research_points`.
- `AgeOnlineApi.MapSeeder`: génération carte 100×100 (archipel), terrain, altitude, rivière, métadonnées.
- Workers Oban (queues: `default:10`, `resource_prod:5`, `recruit:5`, `building_construction:10`):
  - `Workers.ProduceResources`: tick de production périodique.
  - `Workers.FinishRecruit`: finalisation asynchrone des unités.
  - `Workers.FinishBuilding`: finalisation asynchrone des constructions.

## Données et persistance (Postgres)
- Tables principales (12 migrations):
  - `users`: `username` (unique), `password_hash`, `level`, `influence`, `faith`, `gold`, `research_points`, `role` (`player`/`admin`), `xp`, `objectives_completed`, `battles_won`, `battles_defended`, `liberations_done`.
  - `castles`: domaine joueur (`is_castle` flag), ressources, `buildings` (JSONB), `tile_x/tile_y`, `population`.
  - `units`: unités rattachées à un domaine.
  - `map_tiles`: x/y (unique), `terrain_type`, `elevation`, `has_river`, `owner_id`, `color`, `metadata`.
  - tables Oban via migration dédiée (0005).
- Invariants:
  - unicité `users.username`; unicité `map_tiles.(x, y)`.
  - promotion en château: `population >= 500`.
  - format buildings JSONB: `{ "townhall_0": { "key": "townhall", "x": 7, "y": 5, "level": 1 } }`.

## API HTTP actuellement exposée
Routes sécurisées: header `Authorization: Bearer <token>`.

**Publiques**
- `POST /auth/register` | `POST /auth/login`
- `GET /map/tiles?x_min&x_max&y_min&y_max` | `GET /map/points?limit=3000`

**Joueur** (`/api/player/*` ou raccourcis legacy)
- `GET /me` — profil + progression
- `GET /castles` | `POST /castles` | `POST /castles/:id/recruit`
- `PUT /villages/:id/promote` | `POST /villages/:id/capture`
- `POST /villages/:id/buildings` `{key, x, y}` | `DELETE /villages/:id/buildings/:building_id`
- `GET /research` | `POST /research/:node_id`
- `GET /progression` | `POST /progression/battle/won` | `/battle/defended` | `/liberation`

**Admin** (`/api/admin/*`, rôle `admin` requis)
- `GET /stats`
- `GET /users?page&per_page` | `PUT /users/:id`
- `GET /map/tiles` | `PUT /map/tiles/:id` | `GET /map/points` | `POST /map/tiles/transition`
- `GET /castles` | `POST /castles` | `PUT /castles/:id` | `DELETE /castles/:id`

## Exécution, configuration et environnements
- Configuration centralisée dans `config/config.exs` + surcharges `dev.exs`, `test.exs`, `prod.exs`.
- Variables critiques:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `DB_POOL`
- En test (`config/test.exs`):
  - SQL sandbox activé.
  - serveur HTTP, Oban et scheduler désactivés pour des tests déterministes.
- Seed:
  - `mix run priv/repo/seeds.exs` initialise la carte via `MapSeeder`.

## Frontend joueur (`frontend-player/`) - état actuel
- Stack: React 18, TypeScript, Vite 5, PixiJS 7, i18next + react-i18next, **Mantine v7**.
- Vite chunks: `pixi`, `react-vendor`, `i18n-vendor`.
- `src/api.ts`: client API centralisé (`VITE_API_URL` ou `http://localhost:4000`), retour `{ status, body }`.
- `MapViewer.tsx`: rendu PixiJS tactique (carte 100×100). **Ne pas migrer vers Mantine** — conserver les classes CSS custom. Cycle de vie Pixi: une seule `Application`, ne pas recréer à chaque rendu.
- `VillageViewer.tsx`: grille PixiJS 16×12 colonnes pour la gestion du village. Hôtel de ville fixe en (7,5).
- Vues: `MapView`, `VillageView`, `CastleView`, `ResearchView`, `ProgressionView`, `DiplomacyView`, `MessagingView`.
- Traductions: `src/locales/fr.json` + `en.json`.

## Frontend admin (`frontend-admin/`) - état actuel
- Stack: React 18, TypeScript, Vite 5, **Mantine v7** (pas de Pixi), i18next.
- Theme Mantine: `src/theme.ts` (dark, couleurs `adminBlue` + `accent`).
- Layout: `AppShell` (navbar 220px) dans `AdminLayout.tsx`.
- Vues: `DashboardView`, `UsersView`, `CastlesAdminView`, `MapEditorView`, `GameConfigView`, `WorkersView`.
- Traductions: `src/locales/fr.json` + `en.json`.

## Composants Mantine v7 fréquents
- Layout: `AppShell`, `Grid`, `SimpleGrid`, `Stack`, `Group`, `Center`, `Box`
- Data: `Table` (compound: `Table.Thead/Tbody/Tr/Td/Th`), `Badge`, `Code`
- Inputs: `TextInput`, `PasswordInput`, `NumberInput`, `Select`, `Checkbox`
- Navigation: `NavLink`, `SegmentedControl`, `Tabs`
- Feedback: `Loader`, `Alert`, `Notifications`, `Collapse`
- Surfaces: `Paper`, `Card`, `Divider`, `Title`, `Text`
- Actions: `Button`, `ActionIcon`

> Attention: Mantine v7 (pas v9 — v9 requiert React 19, projet sur React 18).

## Exigences techniques d'évolution
- Toute évolution backend doit préserver la séparation:
  - route HTTP (`Router`) -> service métier (`VillageService`, `CastleStore`, etc.) -> persistance (`Repo`, schémas).
- Toute mécanique asynchrone longue doit passer par Oban (pas de logique bloquante dans les routes HTTP).
- Toute modification de données persistées doit être accompagnée:
  - d'une migration Ecto explicite,
  - d'une mise à jour des seeds si nécessaire,
  - d'un test minimal couvrant le cas nominal et un cas d'erreur.
- Toute route sécurisée doit valider le JWT avant logique métier.
- Toute erreur d'API doit rester stable et explicite (`error` machine-readable) pour éviter les régressions frontend.

## Exigences techniques i18n (front et back)
- Côté frontend:
  - les chaînes UI doivent migrer vers `i18next/react-i18next` (aucun texte utilisateur en dur).
  - la langue active doit être persistée côté client et restaurée au démarrage.
  - fallback garanti vers `en` si une clé est absente dans la langue courante.
- Côté backend:
  - les codes d'erreur d'API restent stables et agnostiques de la langue (ex: `invalid_request`, `unauthorized`).
  - la traduction des messages utilisateurs se fait côté frontend à partir de ces codes.

## Critères de clarté pour toute contribution
- Toute PR doit documenter l'impact technique dans la description:
  - modules touchés,
  - schéma de données impacté,
  - routes/API impactées,
  - jobs asynchrones impactés,
  - clés i18n ajoutées/modifiées (`fr`/`en`).
- Si un changement touche gameplay + technique, expliciter le lien produit <-> implémentation (ex: capture de territoire -> contrainte d'adjacence en service métier).

## Sécurité et protection des données
- Ne jamais exposer de secret dans le code, les logs, les exemples ou la documentation (`JWT_SECRET`, credentials DB, tokens).
- Tous les endpoints protégés doivent vérifier le JWT avant d'accéder aux données métier.
- Toute action sensible doit vérifier l'appartenance des ressources à l'utilisateur (ownership check systématique).
- Les réponses d'erreur ne doivent pas fuiter d'informations sensibles (stacktrace, SQL brut, secrets, chemins système).

## Contrat API et stabilité des intégrations
- Préserver la compatibilité des formats JSON consommés par le frontend (`status`, `body`, clés de domaine).
- En cas de changement de contrat API, documenter explicitement la rupture et adapter le frontend dans la même contribution.
- Les codes d'erreur machine-readable sont la source de vérité côté client; éviter les changements implicites de wording backend.
- Toute nouvelle route doit définir: schéma d'entrée, schéma de sortie, erreurs possibles, statut HTTP attendu.

## Performance et montée en charge (MMORTS)
- Éviter les traitements coûteux synchrones dans les routes HTTP; déléguer au besoin à Oban.
- Limiter les scans complets non nécessaires (pagination, `limit`, filtres DB, index adaptés).
- Pour les mécaniques périodiques, préférer des jobs idempotents et tolérants aux ré-exécutions.
- Toute fonctionnalité impactant la carte, les ticks ou la production de masse doit mentionner son coût estimé (DB, CPU, fréquence).

## Observabilité et diagnostic
- Journaliser les événements techniques significatifs sans données sensibles (erreurs API, échecs jobs, transitions métier critiques).
- Les messages de log doivent être actionnables et corrélables (contexte minimal: module, action, identifiant métier).
- En cas d'erreur récurrente, fournir un code d'erreur stable pour faciliter le support frontend et le suivi.

## Accessibilité et UX internationale
- Le sélecteur de langue doit être accessible au clavier et compréhensible par lecteur d'écran.
- Toute nouvelle UI doit fonctionner au minimum en `fr` et `en`, y compris états vides, chargement et erreurs.
- Aucune chaîne de fallback ne doit casser la mise en page en cas de clé manquante.

## Définition de terminé (DoD)
- Le code compile et les tests existants pertinents passent.
- Les migrations nécessaires sont présentes et testées localement.
- Les clés i18n `fr`/`en` sont ajoutées et utilisées dans l'UI.
- L'impact technique (API, DB, jobs, i18n) est documenté dans la PR.
- Les risques résiduels et limites connues sont explicités.