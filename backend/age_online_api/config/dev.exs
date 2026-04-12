import Config

config :age_online_api, AgeOnlineApi.Endpoint,
  http: [ip: {0, 0, 0, 0}, port: 4000],
  check_origin: false,
  code_reloader: true,
  debug_errors: true

config :logger, level: :debug
