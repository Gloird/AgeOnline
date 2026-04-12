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

## Architecture du monorepo
- Le dépôt est organisé en deux applications principales:
  - `backend/age_online_api`: API Elixir (Plug + Ecto + Oban) sur Postgres.
  - `frontend`: application React + Vite + TypeScript avec rendu cartographique PixiJS.
- L'orchestration de développement est fournie par `docker-compose.yml` avec 4 services: `db` (Postgres 15), `redis` (Redis 7), `backend` (port 4000), `frontend` (port 5173).
- Le backend est volontairement un socle API minimal Plug (sans Phoenix controllers/templates) pour accélérer le PoC.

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
- `AgeOnlineApi.Auth`:
  - inscription utilisateur + hash PBKDF2.
  - connexion et émission de token JWT (claim `sub`).
  - vérification des tokens.
- `AgeOnlineApi.VillageService`:
  - création d'un village initial à l'inscription.
  - promotion village -> château (seuil population >= 500).
  - capture d'une tuile adjacente selon le niveau joueur.
- `AgeOnlineApi.CastleStore`:
  - création/listing des domaines.
  - recrutement différé avec débit de ressources et job Oban planifié.
- `AgeOnlineApi.MapSeeder`:
  - génération d'une carte 100x100 (archipel), avec type de terrain, altitude, rivière et métadonnées.
- Workers Oban:
  - `Workers.ProduceResources`: tick de production périodique des ressources.
  - `Workers.FinishRecruit`: finalisation asynchrone des unités recrutées.

## Données et persistance (Postgres)
- Tables principales:
  - `users`: compte, hash mot de passe, progression (`level`, `influence`, `faith`).
  - `castles`: domaine joueur (village/château), ressources, bâtiments, position carte (`tile_x`, `tile_y`), population.
  - `units`: unités rattachées à un domaine.
  - `map_tiles`: tuiles de carte (x/y uniques, ownership, terrain, altitude, rivière, couleur, metadata).
  - tables Oban via migration dédiée.
- Invariants importants:
  - unicité `users.username`.
  - unicité `map_tiles.(x, y)`.
  - un domaine ne peut être promu en château que si la population minimale est atteinte.

## API HTTP actuellement exposée
- Authentification:
  - `POST /auth/register`
  - `POST /auth/login`
- Domaine et progression:
  - `GET /player/me`
  - `POST /castles`
  - `GET /castles`
  - `PUT /villages/:id/promote`
  - `POST /villages/:id/capture`
- Militaire:
  - `POST /castles/:id/recruit`
- Carte:
  - `GET /map/tiles`
  - `GET /map/points`
- Les routes sécurisées utilisent le header `Authorization: Bearer <token>`.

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

## Frontend (React/Vite/Pixi) - état actuel
- Stack frontend:
  - React 18 + TypeScript.
  - Vite 5 (chunking manuel: react/pixi/i18n vendors).
  - PixiJS 7 pour la carte et les overlays.
  - `i18next` + `react-i18next` déjà installés.
- API client:
  - centralisée dans `src/api.ts` (base URL `VITE_API_URL` ou `http://localhost:4000`).
  - convention de retour `{ status, body }`.
- UI:
  - `App.tsx` gère auth + dashboard + vues carte/villages/châteaux.
  - `MapViewer.tsx` gère le rendu tactique, zoom, couches et sélection de zones.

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