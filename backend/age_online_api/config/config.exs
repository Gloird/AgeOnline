import Config

config :age_online_api, AgeOnlineApi.Auth,
  jwt_secret: System.get_env("JWT_SECRET") || "change_this_secret_for_dev"

config :age_online_api, AgeOnlineApi.Repo,
  url: System.get_env("DATABASE_URL") || "ecto://ageonline:password@localhost/ageonline_dev",
  pool_size: String.to_integer(System.get_env("DB_POOL") || "10")

config :logger, level: :info

config :age_online_api, ecto_repos: [AgeOnlineApi.Repo]

config :age_online_api, Oban,
  repo: AgeOnlineApi.Repo,
  plugins: [Oban.Plugins.Pruner],
  queues: [default: 10, resource_prod: 5, recruit: 5, building_construction: 10]

import_config "#{config_env()}.exs"
