defmodule AgeOnlineApi.Repo do
  @moduledoc """
  Repo Ecto pour AgeOnlineApi.

  Gère la connexion à la base Postgres configurée via `config/config.exs`.
  """
  use Ecto.Repo,
    otp_app: :age_online_api,
    adapter: Ecto.Adapters.Postgres
end
