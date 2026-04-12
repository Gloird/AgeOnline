# AgeOnline API (PoC)

This is a minimal Plug-based API used for PoC during initial development.

Quick run locally (requires Elixir/Erlang):

```powershell
cd backend/age_online_api
mix deps.get
mix run --no-halt
```

Database setup (Postgres) — local or via `docker compose up db`:

```powershell
export DATABASE_URL="ecto://ageonline:password@localhost/ageonline_dev"
mix ecto.create
mix ecto.migrate
mix run --no-halt
```

Endpoints:
- `POST /auth/register` {username,password}
- `POST /auth/login` {username,password} -> {token}
- `POST /castles` Authorization: Bearer <token> {name} -> creates castle
