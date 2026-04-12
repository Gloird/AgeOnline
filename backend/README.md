# Backend (Elixir + Phoenix) — guide

Recommended: install Erlang + Elixir and Phoenix CLI.

Quick init (recommended) inside `backend/`:

```powershell
# from project root
cd backend
mix phx.new age_online_api --no-ecto --no-dashboard --no-html
# or with ecto:
mix phx.new age_online_api --database postgres

cd age_online_api
mix deps.get
mix ecto.create
mix phx.server
```

If you prefer Docker for dev, the provided `Dockerfile` builds an Elixir image and the compose file exposes port 4000.

Notes:
- We'll use Postgres + Redis. Jobs can be scheduled with Oban.
- For realtime features later, add Phoenix Channels.
