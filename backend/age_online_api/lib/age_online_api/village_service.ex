defmodule AgeOnlineApi.VillageService do
  @moduledoc """
  Service pour gérer la création et la croissance des villages.

  La construction de bâtiments est gérée côté serveur :
  - `add_building/5` dépose un bâtiment, déduit les ressources et planifie un job Oban.
  - `finish_building_construction/2` est appelé par le worker à la fin du délai.
  - `compute_production/1` ne compte que les bâtiments dont la construction est terminée.
  """
  alias AgeOnlineApi.{Repo, Castle, MapTile, User, LevelService}
  import Ecto.Query

  # ── Définitions des bâtiments (côté serveur) ───────────────────────

  @building_production %{
    "townhall"     => %{},
    "farm"         => %{"food" => 5},
    "lumbermill"   => %{"wood" => 6},
    "quarry"       => %{"stone" => 6},
    "house"        => %{},
    "church"       => %{"faith" => 3},
    "market"       => %{"gold" => 4},
    "barracks"     => %{},
    "blacksmith"   => %{},
    "granary"      => %{"food" => 2},
    "fishing_hut"  => %{"food" => 7},
    "hunter_lodge" => %{"food" => 6},
    "woodcutter"   => %{"wood" => 8},
  }

  # Capacité de stockage de base par bâtiment (doit rester synchronisé avec villageData.ts).
  @building_storage %{
    "townhall"     => %{"wood" => 100, "stone" => 100, "food" => 100, "gold" => 50},
    "farm"         => %{"food" => 150},
    "lumbermill"   => %{"wood" => 150},
    "quarry"       => %{"stone" => 150},
    "house"        => %{},
    "church"       => %{"faith" => 100},
    "market"       => %{"gold" => 200},
    "barracks"     => %{},
    "blacksmith"   => %{},
    "granary"      => %{"food" => 400},
    "fishing_hut"  => %{"food" => 120},
    "hunter_lodge" => %{"food" => 120},
    "woodcutter"   => %{"wood" => 120},
  }

  # Effets des recherches débloquées sur la capacité de stockage.
  # Format : {:per_building, bâtiment, ressource, bonus} | {:global_multiplier, ressource, multiplicateur}
  # Doit rester synchronisé avec villageData.ts (RESEARCH_STORAGE_EFFECTS).
  @research_storage_effects %{
    "granary_upgrade"   => [{:per_building, "granary",    "food",  100}],
    "storage_expansion" => [
      {:global_multiplier, "wood",  0.5},
      {:global_multiplier, "stone", 0.5},
      {:global_multiplier, "food",  0.5},
      {:global_multiplier, "gold",  0.5},
    ],
    "advanced_sawmill"  => [{:per_building, "lumbermill", "wood",   80}],
    "advanced_quarry"   => [{:per_building, "quarry",     "stone",  80}],
    "irrigation"        => [{:per_building, "farm",       "food",   50}],
    "commerce"          => [{:per_building, "market",     "gold",  100}],
  }

  @building_costs %{
    "townhall"     => %{wood: 0,  stone: 0},
    "farm"         => %{wood: 30, stone: 10},
    "lumbermill"   => %{wood: 20, stone: 30},
    "quarry"       => %{wood: 25, stone: 15},
    "house"        => %{wood: 15, stone: 10},
    "church"       => %{wood: 40, stone: 60},
    "market"       => %{wood: 35, stone: 25},
    "barracks"     => %{wood: 50, stone: 40},
    "blacksmith"   => %{wood: 30, stone: 50},
    "granary"      => %{wood: 40, stone: 20},
    "fishing_hut"  => %{wood: 20, stone: 5},
    "hunter_lodge" => %{wood: 25, stone: 10},
    "woodcutter"   => %{wood: 15, stone: 10},
  }

  # Taille [largeur, hauteur] pour la détection de chevauchement.
  @building_sizes %{
    "townhall"     => [2, 2],
    "farm"         => [2, 1],
    "lumbermill"   => [1, 1],
    "quarry"       => [1, 1],
    "house"        => [1, 1],
    "church"       => [1, 2],
    "market"       => [2, 1],
    "barracks"     => [2, 2],
    "blacksmith"   => [1, 1],
    "granary"      => [2, 1],
    "fishing_hut"  => [1, 1],
    "hunter_lodge" => [1, 1],
    "woodcutter"   => [1, 1],
  }

  # Temps de base de construction (secondes).
  # Formule : base * (1 + nb_bâtiments_prêts * 0.2), arrondi.
  @build_times %{
    "townhall"     => 0,
    "farm"         => 60,
    "lumbermill"   => 90,
    "quarry"       => 90,
    "house"        => 45,
    "church"       => 180,
    "market"       => 120,
    "barracks"     => 240,
    "blacksmith"   => 150,
    "granary"      => 120,
    "fishing_hut"  => 60,
    "hunter_lodge" => 75,
    "woodcutter"   => 60,
  }

  # ── Création de village ────────────────────────────────────────────

  @doc "Crée un village initial pour un nouvel utilisateur."
  def create_initial_village(user_id) do
    tile =
      (from t in MapTile,
       where: is_nil(t.owner_id) and t.terrain_type != "water",
       where: fragment("COALESCE(?->>'role', '') != 'horizon'", t.metadata),
       order_by: fragment("RANDOM()"),
       limit: 1)
      |> Repo.one()

    if tile do
      create_village_on_tile(user_id, tile)
    else
      {:error, "No available tiles"}
    end
  end

  @doc "Crée un village sur une tuile spécifique."
  def create_village_on_tile(user_id, tile) do
    if tile.terrain_type == "water" do
      {:error, "Cannot create village on water"}
    else
      village_attrs = %{
        owner_id: user_id,
        name: "Village de #{user_id}",
        population: 100,
        influence_pts: 0,
        faith: 0,
        is_castle: false,
        tile_x: tile.x,
        tile_y: tile.y,
        resources: %{"wood" => 100, "stone" => 80, "gold" => 50, "food" => 50},
        buildings: %{"townhall_0" => %{"key" => "townhall", "x" => 7, "y" => 5, "level" => 1}}
      }

      Repo.transaction(fn ->
        {:ok, village} =
          %Castle{}
          |> Castle.changeset(village_attrs)
          |> Repo.insert()

        tile
        |> MapTile.changeset(%{owner_id: user_id})
        |> Repo.update!()

        village
      end)
    end
  end

  # ── Promotion château ──────────────────────────────────────────────

  @doc "Promouvoir un village en château si population ≥ seuil."
  def promote_to_castle(village_id, user_id) do
    village = Repo.get(Castle, village_id)

    unless village && village.owner_id == user_id do
      {:error, "Village not found or unauthorized"}
    else
      if village.population >= 500 do
        Repo.transaction(fn ->
          {:ok, castle} =
            village
            |> Castle.changeset(%{is_castle: true})
            |> Repo.update()

          # Mise à jour de l'influence (statistique diplomatique, indépendante du niveau)
          user = Repo.get(User, user_id)
          new_influence = (user.influence || 0) + 50

          user
          |> User.changeset(%{influence: new_influence})
          |> Repo.update!()

          castle
        end)
        |> tap(fn
          {:ok, _} -> LevelService.process_progress(user_id, :village_promoted)
          _ -> :noop
        end)
      else
        {:error, "Insufficient population (need 500, have #{village.population})"}
      end
    end
  end

  # ── Capture de territoire ──────────────────────────────────────────

  @doc "Capture une zone adjacente (créer nouveau village)."
  def capture_adjacent_tile(user_id, from_village_id, target_x, target_y) do
    user = Repo.get(User, user_id)
    village = Repo.get(Castle, from_village_id)

    cond do
      !user || !village || village.owner_id != user_id ->
        {:error, "Village not found or unauthorized"}

      user.level < 2 ->
        {:error, "Insufficient level (need 2)"}

      abs(village.tile_x - target_x) > 1 || abs(village.tile_y - target_y) > 1 ->
        {:error, "Target tile must be adjacent"}

      true ->
        target_tile = Repo.get_by(MapTile, x: target_x, y: target_y)

        if target_tile && is_nil(target_tile.owner_id) && target_tile.terrain_type != "water" do
          result = create_village_on_tile(user_id, target_tile)

          case result do
            {:ok, _} -> LevelService.process_progress(user_id, :territory_captured)
            _ -> :noop
          end

          result
        else
          {:error, "Target tile not available"}
        end
    end
  end

  # ── Gestion des bâtiments ──────────────────────────────────────────

  @doc """
  Pose un nouveau bâtiment sur la grille du village.

  - Vérifie propriété, ressources et absence de chevauchement.
  - Déduit les ressources côté serveur.
  - Calcule le temps de construction basé sur le nombre de bâtiments déjà prêts.
  - Stocke `constructing_until` (Unix timestamp secondes) sur le bâtiment.
  - Planifie un job Oban `FinishBuilding` à l'échéance.
  """
  def add_building(village_id, user_id, key, x, y) do
    village = Repo.get(Castle, village_id)

    cond do
      !village ->
        {:error, "village_not_found"}

      village.owner_id != user_id ->
        {:error, "unauthorized"}

      village.is_castle ->
        {:error, "not_a_village"}

      !Map.has_key?(@building_costs, key) ->
        {:error, "unknown_building"}

      true ->
        cost = @building_costs[key]
        resources = village.resources || %{}
        wood  = Map.get(resources, "wood",  0) || 0
        stone = Map.get(resources, "stone", 0) || 0

        cond do
          wood  < cost.wood  -> {:error, "insufficient_resources"}
          stone < cost.stone -> {:error, "insufficient_resources"}

          overlaps_existing?(village.buildings || %{}, key, x, y) ->
            {:error, "placement_conflict"}

          true ->
            buildings    = village.buildings || %{}
            ready_count  = count_ready_buildings(buildings)
            base_secs    = Map.get(@build_times, key, 0)
            build_secs   = compute_build_time(base_secs, ready_count)

            building_id = "#{key}_#{:erlang.unique_integer([:positive]) |> abs()}"

            building_entry = %{
              "key"   => key,
              "x"     => x,
              "y"     => y,
              "level" => 1
            }

            {building_entry, finish_at} =
              if build_secs > 0 do
                at = DateTime.utc_now() |> DateTime.add(build_secs)
                unix = DateTime.to_unix(at)
                {Map.put(building_entry, "constructing_until", unix), at}
              else
                {building_entry, nil}
              end

            new_buildings = Map.put(buildings, building_id, building_entry)
            new_resources = resources
              |> Map.put("wood",  wood  - cost.wood)
              |> Map.put("stone", stone - cost.stone)

            Repo.transaction(fn ->
              {:ok, updated} =
                village
                |> Castle.changeset(%{buildings: new_buildings, resources: new_resources})
                |> Repo.update()

              # Planifier la finalisation de la construction
              if finish_at do
                %{"village_id" => village_id, "building_id" => building_id}
                |> AgeOnlineApi.Workers.FinishBuilding.new(scheduled_at: finish_at)
                |> Oban.insert()
              end

              updated
            end)
            |> tap(fn
              {:ok, _} -> LevelService.process_progress(user_id, :building_constructed)
              _ -> :noop
            end)
        end
    end
  end

  @doc "Supprime un bâtiment posé (démolition). L'hôtel de ville ne peut pas être démoli."
  def remove_building(village_id, user_id, building_id) do
    village = Repo.get(Castle, village_id)

    cond do
      !village ->
        {:error, "village_not_found"}

      village.owner_id != user_id ->
        {:error, "unauthorized"}

      true ->
        buildings = village.buildings || %{}
        building  = Map.get(buildings, building_id)

        cond do
          is_nil(building) ->
            {:error, "building_not_found"}

          building["key"] == "townhall" ->
            {:error, "cannot_demolish_townhall"}

          true ->
            new_buildings = Map.delete(buildings, building_id)
            village
            |> Castle.changeset(%{buildings: new_buildings})
            |> Repo.update()
        end
    end
  end

  @doc """
  Finalise la construction d'un bâtiment (appelé par le worker Oban FinishBuilding).

  Supprime le champ `constructing_until` afin que le bâtiment commence à
  contribuer à la production au prochain tick.
  """
  def finish_building_construction(village_id, building_id) do
    village = Repo.get(Castle, village_id)

    if village do
      buildings = village.buildings || %{}

      case Map.get(buildings, building_id) do
        nil ->
          {:error, "building_not_found"}

        building ->
          finished = Map.delete(building, "constructing_until")
          new_buildings = Map.put(buildings, building_id, finished)

          village
          |> Castle.changeset(%{buildings: new_buildings})
          |> Repo.update()
      end
    else
      {:error, "village_not_found"}
    end
  end

  # ── Production ─────────────────────────────────────────────────────

  @doc """
  Calcule la capacité de stockage totale d'un village en tenant compte des
  bâtiments terminés et des recherches débloquées par le joueur.

  - `castle`          : le village (schéma Castle)
  - `researched_nodes`: liste des identifiants de recherche débloqués
  """
  def compute_storage_capacity(castle, researched_nodes \\ []) do
    buildings      = castle.buildings || %{}
    now_unix       = DateTime.utc_now() |> DateTime.to_unix()
    empty          = %{"wood" => 0, "stone" => 0, "food" => 0, "gold" => 0, "faith" => 0}
    researched_set = MapSet.new(researched_nodes)

    # Cumul du stockage de base + comptage par clé de bâtiment
    {totals, count_by_key} =
      Enum.reduce(buildings, {empty, %{}}, fn {_id, b}, {acc_t, acc_c} ->
        if building_ready?(b, now_unix) do
          key     = b["key"] || ""
          storage = Map.get(@building_storage, key, %{})
          new_t   = Enum.reduce(storage, acc_t, fn {res, amount}, t ->
            Map.update(t, res, amount, &(&1 + amount))
          end)
          new_c   = Map.update(acc_c, key, 1, &(&1 + 1))
          {new_t, new_c}
        else
          {acc_t, acc_c}
        end
      end)

    # Collecte des bonus issus des recherches débloquées
    {per_building_bonuses, global_multipliers} =
      Enum.reduce(@research_storage_effects, {%{}, %{}}, fn {node_id, effects}, acc ->
        if MapSet.member?(researched_set, node_id) do
          Enum.reduce(effects, acc, fn effect, {pb, gm} ->
            case effect do
              {:per_building, bkey, res, bonus} ->
                cur = Map.get(pb, bkey, %{})
                {Map.put(pb, bkey, Map.update(cur, res, bonus, &(&1 + bonus))), gm}

              {:global_multiplier, res, mult} ->
                {pb, Map.update(gm, res, mult, &(&1 + mult))}
            end
          end)
        else
          acc
        end
      end)

    # Application des bonus par bâtiment
    totals =
      Enum.reduce(per_building_bonuses, totals, fn {bkey, bonuses}, t ->
        count = Map.get(count_by_key, bkey, 0)
        Enum.reduce(bonuses, t, fn {res, bonus}, t2 ->
          Map.update(t2, res, bonus * count, &(&1 + bonus * count))
        end)
      end)

    # Application des multiplicateurs globaux (arrondi)
    Enum.reduce(global_multipliers, totals, fn {res, mult}, t ->
      Map.update(t, res, 0, &round(&1 * (1 + mult)))
    end)
  end

  @doc """
  Calcule la production totale de ressources d'un village/château.

  Seuls les bâtiments dont la construction est terminée sont comptés.
  """
  def compute_production(castle) do
    buildings = castle.buildings || %{}
    now_unix  = DateTime.utc_now() |> DateTime.to_unix()
    empty     = %{"wood" => 0, "stone" => 0, "food" => 0, "gold" => 0, "faith" => 0}

    Enum.reduce(buildings, empty, fn {_id, b}, acc ->
      if building_ready?(b, now_unix) do
        prod  = Map.get(@building_production, b["key"], %{})
        level = b["level"] || 1

        Enum.reduce(prod, acc, fn {res, amount}, acc2 ->
          Map.update(acc2, res, amount * level, &(&1 + amount * level))
        end)
      else
        acc
      end
    end)
  end

  # ── Helpers privés ─────────────────────────────────────────────────

  # Formule : temps_base * (1 + nb_prêts * 0.2), arrondi.
  defp compute_build_time(0, _), do: 0
  defp compute_build_time(base, ready_count) do
    round(base * (1.0 + ready_count * 0.2))
  end

  # Compte les bâtiments (hors townhall) dont la construction est terminée.
  defp count_ready_buildings(buildings) do
    now_unix = DateTime.utc_now() |> DateTime.to_unix()

    buildings
    |> Map.values()
    |> Enum.count(fn b ->
      b["key"] != "townhall" && building_ready?(b, now_unix)
    end)
  end

  # Un bâtiment est prêt si `constructing_until` est absent ou dans le passé.
  defp building_ready?(building, now_unix) do
    case Map.get(building, "constructing_until") do
      nil   -> true
      until -> until <= now_unix
    end
  end

  # Vérifie le chevauchement avec les bâtiments existants.
  defp overlaps_existing?(buildings, new_key, nx, ny) do
    [nw, nh] = Map.get(@building_sizes, new_key, [1, 1])

    Enum.any?(buildings, fn {_id, existing} ->
      [ew, eh] = Map.get(@building_sizes, existing["key"] || "", [1, 1])
      ex = existing["x"]
      ey = existing["y"]

      is_integer(ex) && is_integer(ey) &&
        nx < ex + ew && nx + nw > ex &&
        ny < ey + eh && ny + nh > ey
    end)
  end
end
