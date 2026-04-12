defmodule AgeOnlineApi.Workers.FinishBuilding do
  @moduledoc """
  Worker Oban qui finalise la construction d'un bâtiment après le délai prévu.

  Ce worker est planifié par `VillageService.add_building/5` avec `scheduled_at`
  correspondant à la fin du délai de construction. À l'exécution, il supprime
  le champ `constructing_until` du bâtiment afin qu'il commence à contribuer
  à la production au prochain tick du scheduler.
  """
  use Oban.Worker, queue: :building_construction, max_attempts: 5

  alias AgeOnlineApi.VillageService

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"village_id" => village_id, "building_id" => building_id}}) do
    case VillageService.finish_building_construction(village_id, building_id) do
      {:ok, _}                        -> :ok
      {:error, "building_not_found"}  -> :ok  # bâtiment déjà démoli, job ignoré
      {:error, "village_not_found"}   -> :ok  # village supprimé, job ignoré
      {:error, reason}                ->
        {:error, "finish_building failed: #{inspect(reason)}"}
    end
  end
end
