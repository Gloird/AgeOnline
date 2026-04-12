defmodule AgeOnlineApi.Application do
  @moduledoc """
  Point d'entrée de l'application AgeOnlineApi.

  Ce module démarre les processus enfants essentiels :
  - le dépôt Ecto (`AgeOnlineApi.Repo`) pour la persistance Postgres,
  - Oban pour l'exécution des jobs en arrière-plan,
  - le serveur HTTP (Plug.Cowboy) qui expose l'API REST,
  - un scheduler léger (`AgeOnlineApi.Scheduler`) qui enfile périodiquement des jobs.

  La documentation et les commentaires sont en français pour faciliter la maintenance.
  """
  use Application

  @doc "Démarre la supervision des processus de l'application."
  def start(_type, _args) do
    children =
      [AgeOnlineApi.Repo]
      |> maybe_add_oban()
      |> maybe_add_http_server()
      |> maybe_add_scheduler()

    opts = [strategy: :one_for_one, name: AgeOnlineApi.Supervisor]
    Supervisor.start_link(children, opts)
  end

  defp maybe_add_oban(children) do
    if Application.get_env(:age_online_api, :start_oban, true) do
      children ++ [{Oban, Application.fetch_env!(:age_online_api, Oban)}]
    else
      children
    end
  end

  defp maybe_add_http_server(children) do
    if Application.get_env(:age_online_api, :start_http_server, true) do
      children ++ [{Plug.Cowboy, scheme: :http, plug: AgeOnlineApi.Router, options: [port: 4000]}]
    else
      children
    end
  end

  defp maybe_add_scheduler(children) do
    if Application.get_env(:age_online_api, :start_scheduler, true) do
      children ++ [AgeOnlineApi.Scheduler]
    else
      children
    end
  end
end
