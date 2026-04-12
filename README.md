# AgeOnline — Monorepo (PoC scaffold)

Projet monorepo pour AgeOnline (backend Elixir/Phoenix recommandé) et frontend React PWA.

Structure:
- `backend/` — instructions & Dockerfile pour Elixir + Phoenix
- `frontend/` — React + Vite PWA PoC (FR/EN i18n scaffold)
- `docker-compose.yml` — services dev: db, redis, frontend, backend (building)

Quick start (dev):

1. Installer dépendances localement:

   - Backend: Elixir + Erlang, Phoenix (voir `backend/README.md`)
   - Frontend: Node.js 18+, npm/yarn

2. Démarrer les services en dev (après création du projet Phoenix):

```powershell
docker compose up --build
```

Notes:
- Le dossier `backend/` contient un guide pour initialiser une application Phoenix recommandée.
- Le `frontend/` est un PWA PoC prêt à `npm install`.
