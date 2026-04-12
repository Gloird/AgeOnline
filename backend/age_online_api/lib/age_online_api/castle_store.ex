defmodule AgeOnlineApi.CastleStore do
  @moduledoc """
  Couche d'accès aux données pour les châteaux.

  Ce module fournit des fonctions utilitaires pour créer, lister et récupérer
  des châteaux en base via Ecto. Il sert d'API interne réutilisable par le
  router et les workers.
  """

  import Ecto.Query, only: [from: 2]

  alias AgeOnlineApi.{Castle, Repo}

  @unit_cost %{"wood" => 5, "stone" => 3, "gold" => 2}
  @base_recruit_seconds 10

  @doc "Crée un château initialisé avec des ressources et bâtiments de base."
  def create_castle(owner, name) do
    attrs = %{
      name: name,
      resources: %{"wood" => 100, "stone" => 80, "gold" => 50},
      buildings: %{"townhall" => %{"level" => 1}},
      owner_id: owner
    }

    %Castle{}
    |> Castle.changeset(attrs)
    |> Repo.insert()
  end

  @doc "Liste les châteaux appartenant à `owner` (owner = user_id)."
  def list_castles_by_owner(owner) do
    Repo.all(from c in Castle, where: c.owner_id == ^owner)
  end

  @doc "Programme un recrutement d'unites et debite les ressources du chateau."
  def recruit_units(owner_id, castle_id, amount) when is_integer(amount) and amount > 0 do
    case Repo.get(Castle, castle_id) do
      %Castle{owner_id: ^owner_id} = castle ->
        required = mul_cost(@unit_cost, amount)
        current = normalize_resources(castle.resources)

        if affordable?(current, required) do
          new_resources = subtract_resources(current, required)
          delay_seconds = amount * @base_recruit_seconds

          Repo.transaction(fn ->
            {:ok, _castle} =
              castle
              |> Castle.changeset(%{resources: new_resources})
              |> Repo.update()

            job =
              %{castle_id: castle_id, unit_type: "militia", count: amount}
              |> AgeOnlineApi.Workers.FinishRecruit.new(schedule_in: delay_seconds)

            {:ok, _job} = Oban.insert(job)

            %{status: "queued", castle_id: castle_id, unit_type: "militia", count: amount, ready_in_seconds: delay_seconds}
          end)
          |> case do
            {:ok, payload} -> {:ok, payload}
            {:error, _reason} -> {:error, "recruit_failed"}
          end
        else
          {:error, "insufficient_resources"}
        end

      %Castle{} ->
        {:error, "forbidden"}

      nil ->
        {:error, "castle_not_found"}
    end
  end

  def recruit_units(_owner_id, _castle_id, _amount), do: {:error, "invalid_amount"}

  @doc "Récupère un château par son `id` (lève si introuvable)."
  def get_castle!(id), do: Repo.get!(Castle, id)

  defp normalize_resources(resources) when is_map(resources) do
    %{
      "wood" => Map.get(resources, "wood", 0) || 0,
      "stone" => Map.get(resources, "stone", 0) || 0,
      "gold" => Map.get(resources, "gold", 0) || 0
    }
  end

  defp normalize_resources(_), do: %{"wood" => 0, "stone" => 0, "gold" => 0}

  defp mul_cost(cost, amount) do
    Map.new(cost, fn {k, v} -> {k, v * amount} end)
  end

  defp affordable?(current, required) do
    Enum.all?(required, fn {k, v} -> Map.get(current, k, 0) >= v end)
  end

  defp subtract_resources(current, required) do
    Map.new(current, fn {k, v} -> {k, v - Map.get(required, k, 0)} end)
  end
end
