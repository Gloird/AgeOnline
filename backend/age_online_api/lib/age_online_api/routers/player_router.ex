defmodule AgeOnlineApi.Routers.PlayerRouter do
  @moduledoc """
  Router pour les endpoints joueur.

  Toutes les routes (sauf auth) nécessitent un JWT valide.
  Préfixe: /api/player
  """
  use Plug.Router

  plug :match
  plug Plug.Parsers, parsers: [:json], json_decoder: Jason
  plug AgeOnlineApi.Plugs.AuthPlug
  plug :dispatch

  # --- Domaines / Villages / Châteaux ---

  get "/me" do
    user_id = conn.assigns[:current_user_id]

    case AgeOnlineApi.Repo.get(AgeOnlineApi.User, user_id) do
      %AgeOnlineApi.User{} = user ->
        body = %{
          id: user.id,
          username: user.username,
          level: user.level,
          xp: user.xp || 0,
          influence: user.influence,
          faith: user.faith,
          gold: user.gold,
          role: user.role,
          research_points: user.research_points || 0
        }
        send_resp(conn, 200, Jason.encode!(body))

      nil ->
        send_resp(conn, 404, Jason.encode!(%{error: "user_not_found"}))
    end
  end

  post "/castles" do
    user_id = conn.assigns[:current_user_id]
    %{"name" => name} = conn.body_params

    case AgeOnlineApi.CastleStore.create_castle(user_id, name) do
      {:ok, castle} ->
        send_resp(conn, 201, Jason.encode!(serialize_castle(castle)))

      {:error, changeset} ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid", details: inspect(changeset)}))
    end
  end

  get "/castles" do
    user_id = conn.assigns[:current_user_id]
    castles = AgeOnlineApi.CastleStore.list_castles_by_owner(user_id)
    body = Enum.map(castles, &serialize_castle/1)
    send_resp(conn, 200, Jason.encode!(body))
  end

  post "/castles/:id/recruit" do
    user_id = conn.assigns[:current_user_id]

    with {:ok, amount} <- parse_positive_int(conn.body_params["amount"]),
         {:ok, castle_id} <- parse_positive_int(id) do
      case AgeOnlineApi.CastleStore.recruit_units(user_id, castle_id, amount) do
        {:ok, payload} ->
          send_resp(conn, 202, Jason.encode!(payload))

        {:error, reason} ->
          send_resp(conn, 400, Jason.encode!(%{error: reason}))
      end
    else
      _ ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  put "/villages/:id/promote" do
    user_id = conn.assigns[:current_user_id]

    with {:ok, village_id} <- parse_positive_int(id) do
      case AgeOnlineApi.VillageService.promote_to_castle(village_id, user_id) do
        {:ok, castle} ->
          body = %{
            id: castle.id,
            name: castle.name,
            is_castle: castle.is_castle,
            population: castle.population
          }
          send_resp(conn, 200, Jason.encode!(body))

        {:error, reason} ->
          send_resp(conn, 400, Jason.encode!(%{error: reason}))
      end
    else
      _ ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  post "/villages/:id/capture" do
    user_id = conn.assigns[:current_user_id]

    with {:ok, village_id} <- parse_positive_int(id),
         {:ok, target_x} <- parse_positive_int(conn.body_params["target_x"]),
         {:ok, target_y} <- parse_positive_int(conn.body_params["target_y"]) do
      case AgeOnlineApi.VillageService.capture_adjacent_tile(user_id, village_id, target_x, target_y) do
        {:ok, new_village} ->
          body = %{
            id: new_village.id,
            name: new_village.name,
            x: new_village.tile_x,
            y: new_village.tile_y,
            population: new_village.population
          }
          send_resp(conn, 201, Jason.encode!(body))

        {:error, reason} ->
          send_resp(conn, 400, Jason.encode!(%{error: reason}))
      end
    else
      _ ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  post "/villages/:id/buildings" do
    user_id = conn.assigns[:current_user_id]

    with {:ok, village_id} <- parse_positive_int(id),
         %{"key" => key, "x" => x, "y" => y} <- conn.body_params,
         true           <- is_binary(key) and byte_size(key) > 0,
         {:ok, x_int}   <- parse_non_neg_int(x),
         {:ok, y_int}   <- parse_non_neg_int(y) do
      case AgeOnlineApi.VillageService.add_building(village_id, user_id, key, x_int, y_int) do
        {:ok, castle} ->
          send_resp(conn, 201, Jason.encode!(serialize_castle(castle)))

        {:error, reason} ->
          send_resp(conn, 400, Jason.encode!(%{error: reason}))
      end
    else
      _ ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  delete "/villages/:id/buildings/:building_id" do
    user_id = conn.assigns[:current_user_id]

    with {:ok, village_id} <- parse_positive_int(id) do
      case AgeOnlineApi.VillageService.remove_building(village_id, user_id, building_id) do
        {:ok, castle} ->
          send_resp(conn, 200, Jason.encode!(serialize_castle(castle)))

        {:error, reason} ->
          send_resp(conn, 400, Jason.encode!(%{error: reason}))
      end
    else
      _ ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  # --- Recherche ---

  get "/research" do
    user_id = conn.assigns[:current_user_id]

    case AgeOnlineApi.ResearchService.get_research(user_id) do
      {:ok, data} ->
        send_resp(conn, 200, Jason.encode!(data))

      {:error, reason} ->
        send_resp(conn, 404, Jason.encode!(%{error: reason}))
    end
  end

  post "/research/:node_id" do
    user_id = conn.assigns[:current_user_id]

    case AgeOnlineApi.ResearchService.unlock_node(user_id, node_id) do
      {:ok, data} ->
        send_resp(conn, 200, Jason.encode!(data))

      {:error, :unknown_node} ->
        send_resp(conn, 404, Jason.encode!(%{error: "unknown_node"}))

      {:error, reason} ->
        send_resp(conn, 400, Jason.encode!(%{error: reason}))
    end
  end

  # --- Progression et niveaux ---

  get "/progression" do
    user_id = conn.assigns[:current_user_id]

    case AgeOnlineApi.LevelService.get_progression(user_id) do
      {:ok, data} ->
        send_resp(conn, 200, Jason.encode!(data))

      {:error, reason} ->
        send_resp(conn, 404, Jason.encode!(%{error: reason}))
    end
  end

  # Rapporte une victoire au combat (stub — à enrichir lors du système de bataille)
  post "/progression/battle/won" do
    user_id = conn.assigns[:current_user_id]

    case AgeOnlineApi.LevelService.report_battle_won(user_id) do
      {:ok, result} ->
        send_resp(conn, 200, Jason.encode!(%{
          xp_gained: result.xp_gained,
          level_ups: result.level_ups,
          new_objectives: result.new_objectives,
          rp_gained: result.rp_gained
        }))

      {:error, reason} ->
        send_resp(conn, 400, Jason.encode!(%{error: inspect(reason)}))
    end
  end

  # Rapporte une défense réussie
  post "/progression/battle/defended" do
    user_id = conn.assigns[:current_user_id]

    case AgeOnlineApi.LevelService.report_battle_defended(user_id) do
      {:ok, result} ->
        send_resp(conn, 200, Jason.encode!(%{
          xp_gained: result.xp_gained,
          level_ups: result.level_ups,
          new_objectives: result.new_objectives,
          rp_gained: result.rp_gained
        }))

      {:error, reason} ->
        send_resp(conn, 400, Jason.encode!(%{error: inspect(reason)}))
    end
  end

  # Rapporte une libération de village (maladie, malédiction, loups)
  post "/progression/liberation" do
    user_id = conn.assigns[:current_user_id]

    case AgeOnlineApi.LevelService.report_liberation(user_id) do
      {:ok, result} ->
        send_resp(conn, 200, Jason.encode!(%{
          xp_gained: result.xp_gained,
          level_ups: result.level_ups,
          new_objectives: result.new_objectives,
          rp_gained: result.rp_gained
        }))

      {:error, reason} ->
        send_resp(conn, 400, Jason.encode!(%{error: inspect(reason)}))
    end
  end

  match _ do
    send_resp(conn, 404, Jason.encode!(%{error: "not_found"}))
  end

  # --- Helpers privés ---

  defp serialize_castle(castle) do
    # Ressources village uniquement (wood, stone, food) — gold et faith sont au niveau joueur.
    village_resources = Map.take(castle.resources || %{}, ["wood", "stone", "food"])

    %{
      id: castle.id,
      owner_id: castle.owner_id,
      name: castle.name,
      tile_x: castle.tile_x,
      tile_y: castle.tile_y,
      population: castle.population,
      influence_pts: castle.influence_pts,
      faith: castle.faith,
      is_castle: castle.is_castle,
      resources: village_resources,
      buildings: castle.buildings,
      inserted_at: castle.inserted_at
    }
  end

  defp parse_positive_int(value) when is_integer(value) and value > 0, do: {:ok, value}

  defp parse_positive_int(value) when is_binary(value) do
    case Integer.parse(value) do
      {int, ""} when int > 0 -> {:ok, int}
      _ -> :error
    end
  end

  defp parse_positive_int(_), do: :error

  # Accepte zéro et les entiers positifs (pour les coordonnées x/y).
  defp parse_non_neg_int(value) when is_integer(value) and value >= 0, do: {:ok, value}

  defp parse_non_neg_int(value) when is_binary(value) do
    case Integer.parse(value) do
      {int, ""} when int >= 0 -> {:ok, int}
      _ -> :error
    end
  end

  defp parse_non_neg_int(_), do: :error
end
