import Config

config :age_online_api, AgeOnlineApi.Repo,
  url: System.get_env("DATABASE_URL") || "ecto://ageonline:password@localhost/ageonline_test",
  pool: Ecto.Adapters.SQL.Sandbox,
  pool_size: 5

config :age_online_api, ecto_repos: [AgeOnlineApi.Repo]

config :age_online_api, :start_http_server, false
config :age_online_api, :start_oban, false
config :age_online_api, :start_scheduler, false

config :logger, level: :warning
