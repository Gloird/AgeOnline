defmodule AgeOnlineApi.Workers.FinishRecruit do
  @moduledoc """
  Worker Oban chargé de finaliser une formation d'unités.

  Lorsqu'un recrutement est planifié, ce worker est programmé pour s'exécuter
  après un délai et insère les unités en base (`units` table).
  """
  use Oban.Worker, queue: :recruit, max_attempts: 3

  alias AgeOnlineApi.{Repo, Unit}

  @impl Oban.Worker
  @doc "Insère `count` unités du `unit_type` pour le château `castle_id`."
  def perform(%Oban.Job{args: %{"castle_id" => castle_id, "unit_type" => unit_type, "count" => count}}) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)
    entries = for _ <- 1..(count || 1) do
      %{castle_id: castle_id, unit_type: unit_type, quantity: 1, inserted_at: now, updated_at: now}
    end
    Repo.insert_all(Unit, entries)
    :ok
  end
end
