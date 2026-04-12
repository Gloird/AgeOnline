defmodule AgeOnlineApi.Workers.ProduceResources do
  @moduledoc """
  Worker Oban qui augmente périodiquement les ressources d'un village/château.

  Seuls les bâtiments dont la construction est terminée contribuent à la
  production. Les taux sont définis dans `VillageService`.

  Séparation des ressources :
  - `wood`, `stone`, `food` → `castle.resources` (ressources du village)
  - `gold`, `faith`         → `user.gold` / `user.faith` (ressources du joueur)

  Chaque ressource est plafonnée à la capacité de stockage calculée par
  `VillageService.compute_storage_capacity/2`, en tenant compte des
  recherches débloquées par le joueur.
  Pour `gold` et `faith`, la capacité est la somme des capacités de tous
  les villages du joueur.
  """
  use Oban.Worker, queue: :resource_prod, max_attempts: 3

  alias AgeOnlineApi.{Repo, Castle, User}
  import Ecto.Query

  # Clés de ressources qui appartiennent au village.
  @village_keys ["wood", "stone", "food"]
  # Clés de ressources qui appartiennent au joueur.
  @player_keys  ["gold", "faith"]

  @impl Oban.Worker
  @doc "Incrémente les ressources du village/château identifié par `castle_id`."
  def perform(%Oban.Job{args: %{"castle_id" => castle_id}}) do
    case Repo.get(Castle, castle_id) do
      nil ->
        :ok

      castle ->
        user             = Repo.get!(User, castle.owner_id)
        researched_nodes = user.researched_nodes || []

        # Capacité du village courant
        village_capacity = AgeOnlineApi.VillageService.compute_storage_capacity(castle, researched_nodes)

        # Capacité globale gold/faith : somme sur tous les villages du joueur
        all_castles = Repo.all(from c in Castle, where: c.owner_id == ^castle.owner_id)
        player_capacity =
          Enum.reduce(all_castles, %{"gold" => 0, "faith" => 0}, fn c, acc ->
            cap = AgeOnlineApi.VillageService.compute_storage_capacity(c, researched_nodes)
            %{
              "gold"  => acc["gold"]  + Map.get(cap, "gold",  0),
              "faith" => acc["faith"] + Map.get(cap, "faith", 0),
            }
          end)

        production = AgeOnlineApi.VillageService.compute_production(castle)

        # Ressources du village : wood, stone, food — plafonnées à la capacité du village
        village_prod = Map.take(production, @village_keys)
        resources = castle.resources || %{}
        new_resources =
          Enum.reduce(village_prod, resources, fn {res, amount}, acc ->
            current  = Map.get(acc, res, 0) || 0
            capacity = Map.get(village_capacity, res, 0)
            updated  = current + amount
            # Si la capacité est définie (> 0) on plafonne, sinon on laisse croître
            capped   = if capacity > 0, do: min(updated, capacity), else: updated
            Map.put(acc, res, capped)
          end)

        # Ressources du joueur : gold, faith — plafonnées à la somme des capacités
        player_prod = Map.take(production, @player_keys)

        Repo.transaction(fn ->
          castle
          |> Castle.changeset(%{resources: new_resources})
          |> Repo.update!()

          if map_size(player_prod) > 0 do
            gold_cap  = Map.get(player_capacity, "gold",  0)
            faith_cap = Map.get(player_capacity, "faith", 0)

            new_gold  = (user.gold  || 0) + Map.get(player_prod, "gold",  0)
            new_faith = (user.faith || 0) + Map.get(player_prod, "faith", 0)

            new_gold  = if gold_cap  > 0, do: min(new_gold,  gold_cap),  else: new_gold
            new_faith = if faith_cap > 0, do: min(new_faith, faith_cap), else: new_faith

            user
            |> User.changeset(%{gold: new_gold, faith: new_faith})
            |> Repo.update!()
          end
        end)

        :ok
    end
  end
end
