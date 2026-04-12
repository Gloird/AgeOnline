import Config

config :age_online_api, AgeOnlineApi.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 4001],
  check_origin: false

config :logger, level: :warn
