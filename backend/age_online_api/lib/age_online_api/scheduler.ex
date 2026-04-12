defmodule AgeOnlineApi.Scheduler do
  @moduledoc """
  Scheduler léger pour le PoC.

  Ce GenServer enfile périodiquement des jobs Oban pour la production de
  ressources de chaque château. L'intervalle est configuré via `@interval_ms`.
  """
  use GenServer
  alias AgeOnlineApi.{Repo, Castle}

  # Intervalle en millisecondes entre deux ticks du scheduler (60s pour PoC)
  @interval_ms 60_000

  @doc "Démarre le scheduler."
  def start_link(_) do
    GenServer.start_link(__MODULE__, %{}, name: __MODULE__)
  end

  @impl GenServer
  def init(state) do
    schedule_tick()
    {:ok, state}
  end

  @impl GenServer
  def handle_info(:tick, state) do
    enqueue_production_jobs()
    schedule_tick()
    {:noreply, state}
  end

  defp schedule_tick do
    Process.send_after(self(), :tick, @interval_ms)
  end

  # Parcourt tous les châteaux et crée un job Oban pour la production.
  defp enqueue_production_jobs do
    castles = Repo.all(Castle)
    for c <- castles do
      job = %{"castle_id" => c.id} |> AgeOnlineApi.Workers.ProduceResources.new()
      Oban.insert(job)
    end
  end
end
