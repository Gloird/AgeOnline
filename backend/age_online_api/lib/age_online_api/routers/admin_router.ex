defmodule AgeOnlineApi.Routers.AdminRouter do
  @moduledoc """
  Router pour les endpoints d'administration.

  Toutes les routes nécessitent un JWT valide avec rôle "admin".
  Préfixe: /api/admin
  """
  use Plug.Router

  import Ecto.Query

  alias AgeOnlineApi.{Repo, User, Castle, MapTile, Unit}

  plug :match
  plug Plug.Parsers, parsers: [:json], json_decoder: Jason
  plug AgeOnlineApi.Plugs.AuthPlug
  plug AgeOnlineApi.Plugs.AdminAuthPlug
  plug :dispatch

  # --- Statistiques globales ---

  get "/stats" do
    stats = %{
      total_users: Repo.aggregate(User, :count),
      total_castles: Repo.aggregate(Castle, :count),
      total_villages: Repo.aggregate(from(c in Castle, where: c.is_castle == false), :count),
      total_promoted: Repo.aggregate(from(c in Castle, where: c.is_castle == true), :count),
      total_units: Repo.aggregate(Unit, :count),
      total_map_tiles: Repo.aggregate(MapTile, :count)
    }

    send_resp(conn, 200, Jason.encode!(stats))
  end

  # --- Gestion des utilisateurs ---

  get "/users" do
    page = parse_int_param(conn.params["page"], 1)
    per_page = parse_int_param(conn.params["per_page"], 50) |> min(200)
    offset = (page - 1) * per_page

    users =
      from(u in User,
        order_by: [asc: u.id],
        limit: ^per_page,
        offset: ^offset,
        select: %{
          id: u.id,
          username: u.username,
          level: u.level,
          influence: u.influence,
          faith: u.faith,
          role: u.role,
          inserted_at: u.inserted_at
        }
      )
      |> Repo.all()

    total = Repo.aggregate(User, :count)

    send_resp(conn, 200, Jason.encode!(%{users: users, total: total, page: page, per_page: per_page}))
  end

  put "/users/:id" do
    with {:ok, user_id} <- parse_positive_int(id),
         %User{} = user <- Repo.get(User, user_id) do
      allowed_fields = Map.take(conn.body_params, ["level", "influence", "faith", "role"])

      attrs =
        allowed_fields
        |> Enum.reduce(%{}, fn
          {"level", v}, acc when is_integer(v) -> Map.put(acc, :level, v)
          {"influence", v}, acc when is_integer(v) -> Map.put(acc, :influence, v)
          {"faith", v}, acc when is_integer(v) -> Map.put(acc, :faith, v)
          {"role", v}, acc when v in ["player", "admin"] -> Map.put(acc, :role, v)
          _, acc -> acc
        end)

      case user |> User.changeset(attrs) |> Repo.update() do
        {:ok, updated} ->
          body = %{
            id: updated.id,
            username: updated.username,
            level: updated.level,
            influence: updated.influence,
            faith: updated.faith,
            role: updated.role
          }
          send_resp(conn, 200, Jason.encode!(body))

        {:error, _changeset} ->
          send_resp(conn, 400, Jason.encode!(%{error: "update_failed"}))
      end
    else
      nil -> send_resp(conn, 404, Jason.encode!(%{error: "user_not_found"}))
      _ -> send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  # --- Gestion de la carte ---

  get "/map/tiles" do
    x_min = parse_int_param(conn.params["x_min"], 0)
    x_max = parse_int_param(conn.params["x_max"], 100)
    y_min = parse_int_param(conn.params["y_min"], 0)
    y_max = parse_int_param(conn.params["y_max"], 100)

    tiles =
      from(t in MapTile,
        where: t.x >= ^x_min and t.x <= ^x_max and t.y >= ^y_min and t.y <= ^y_max
      )
      |> Repo.all()

    body =
      Enum.map(tiles, fn t ->
        %{
          id: t.id,
          x: t.x,
          y: t.y,
          terrain_type: t.terrain_type,
          elevation: t.elevation,
          has_river: t.has_river,
          color_hex: t.color_hex,
          owner_id: t.owner_id,
          metadata: t.metadata
        }
      end)

    send_resp(conn, 200, Jason.encode!(body))
  end

  put "/map/tiles/:tile_id" do
    with {:ok, tid} <- parse_positive_int(tile_id),
         %MapTile{} = tile <- Repo.get(MapTile, tid) do
      allowed = Map.take(conn.body_params, [
        "terrain_type", "elevation", "has_river", "color_hex", "owner_id", "metadata"
      ])

      attrs =
        allowed
        |> Enum.reduce(%{}, fn
          {"terrain_type", v}, acc when v in ["plain", "forest", "mountain", "water"] -> Map.put(acc, :terrain_type, v)
          {"elevation", v}, acc when is_integer(v) and v >= 0 and v <= 100 -> Map.put(acc, :elevation, v)
          {"has_river", v}, acc when is_boolean(v) -> Map.put(acc, :has_river, v)
          {"color_hex", v}, acc when is_binary(v) -> Map.put(acc, :color_hex, v)
          {"owner_id", v}, acc when is_integer(v) or is_nil(v) -> Map.put(acc, :owner_id, v)
          {"metadata", v}, acc when is_map(v) -> Map.put(acc, :metadata, v)
          _, acc -> acc
        end)

      case tile |> MapTile.changeset(attrs) |> Repo.update() do
        {:ok, updated} ->
          send_resp(conn, 200, Jason.encode!(%{
            id: updated.id, x: updated.x, y: updated.y,
            terrain_type: updated.terrain_type, elevation: updated.elevation,
            has_river: updated.has_river, color_hex: updated.color_hex,
            owner_id: updated.owner_id, metadata: updated.metadata
          }))

        {:error, _} ->
          send_resp(conn, 400, Jason.encode!(%{error: "update_failed"}))
      end
    else
      nil -> send_resp(conn, 404, Jason.encode!(%{error: "tile_not_found"}))
      _ -> send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  # --- Gestion des domaines (villages/châteaux) ---

  get "/castles" do
    page = parse_int_param(conn.params["page"], 1)
    per_page = parse_int_param(conn.params["per_page"], 50) |> min(200)
    offset = (page - 1) * per_page

    castles =
      from(c in Castle,
        order_by: [asc: c.id],
        limit: ^per_page,
        offset: ^offset
      )
      |> Repo.all()

    total = Repo.aggregate(Castle, :count)

    body = Enum.map(castles, &serialize_castle/1)

    send_resp(conn, 200, Jason.encode!(%{castles: body, total: total, page: page, per_page: per_page}))
  end

  post "/castles" do
    params = conn.body_params

    attrs = %{
      name: params["name"] || "Nouveau domaine",
      owner_id: params["owner_id"],
      tile_x: params["tile_x"],
      tile_y: params["tile_y"],
      population: params["population"] || 100,
      is_castle: params["is_castle"] || false,
      resources: params["resources"] || %{"wood" => 100, "stone" => 80, "gold" => 50},
      buildings: params["buildings"] || %{"townhall" => %{"level" => 1}},
      influence_pts: params["influence_pts"] || 0,
      faith: params["faith"] || 0
    }

    case %Castle{} |> Castle.changeset(attrs) |> Repo.insert() do
      {:ok, castle} ->
        # Marquer la tuile comme occupée si tile_x/tile_y sont fournis
        if castle.tile_x && castle.tile_y do
          case Repo.get_by(MapTile, x: castle.tile_x, y: castle.tile_y) do
            %MapTile{} = tile ->
              tile |> MapTile.changeset(%{owner_id: castle.owner_id}) |> Repo.update()
            nil -> :ok
          end
        end

        send_resp(conn, 201, Jason.encode!(serialize_castle(castle)))

      {:error, changeset} ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid", details: inspect(changeset)}))
    end
  end

  put "/castles/:id" do
    with {:ok, castle_id} <- parse_positive_int(id),
         %Castle{} = castle <- Repo.get(Castle, castle_id) do
      allowed = Map.take(conn.body_params, [
        "name", "population", "influence_pts", "faith", "is_castle",
        "tile_x", "tile_y", "resources", "buildings", "owner_id"
      ])

      attrs =
        allowed
        |> Enum.reduce(%{}, fn
          {"name", v}, acc when is_binary(v) -> Map.put(acc, :name, v)
          {"population", v}, acc when is_integer(v) -> Map.put(acc, :population, v)
          {"influence_pts", v}, acc when is_integer(v) -> Map.put(acc, :influence_pts, v)
          {"faith", v}, acc when is_integer(v) -> Map.put(acc, :faith, v)
          {"is_castle", v}, acc when is_boolean(v) -> Map.put(acc, :is_castle, v)
          {"tile_x", v}, acc when is_integer(v) -> Map.put(acc, :tile_x, v)
          {"tile_y", v}, acc when is_integer(v) -> Map.put(acc, :tile_y, v)
          {"resources", v}, acc when is_map(v) -> Map.put(acc, :resources, v)
          {"buildings", v}, acc when is_map(v) -> Map.put(acc, :buildings, v)
          {"owner_id", v}, acc when is_integer(v) -> Map.put(acc, :owner_id, v)
          _, acc -> acc
        end)

      case castle |> Castle.changeset(attrs) |> Repo.update() do
        {:ok, updated} ->
          send_resp(conn, 200, Jason.encode!(serialize_castle(updated)))

        {:error, _} ->
          send_resp(conn, 400, Jason.encode!(%{error: "update_failed"}))
      end
    else
      nil -> send_resp(conn, 404, Jason.encode!(%{error: "castle_not_found"}))
      _ -> send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  delete "/castles/:id" do
    with {:ok, castle_id} <- parse_positive_int(id),
         %Castle{} = castle <- Repo.get(Castle, castle_id) do
      # Libérer la tuile associée
      if castle.tile_x && castle.tile_y do
        case Repo.get_by(MapTile, x: castle.tile_x, y: castle.tile_y) do
          %MapTile{} = tile ->
            tile |> MapTile.changeset(%{owner_id: nil}) |> Repo.update()
          nil -> :ok
        end
      end

      Repo.delete(castle)
      send_resp(conn, 200, Jason.encode!(%{status: "deleted"}))
    else
      nil -> send_resp(conn, 404, Jason.encode!(%{error: "castle_not_found"}))
      _ -> send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  # --- Points de carte (villages/châteaux visibles) ---

  get "/map/points" do
    limit = parse_int_param(conn.params["limit"], 5000) |> min(10000)

    points =
      from(c in Castle,
        where: not is_nil(c.tile_x) and not is_nil(c.tile_y),
        left_join: t in MapTile,
        on: t.x == c.tile_x and t.y == c.tile_y,
        left_join: u in User,
        on: u.id == c.owner_id,
        order_by: [asc: c.id],
        limit: ^limit,
        select: %{
          id: c.id,
          name: c.name,
          is_castle: c.is_castle,
          tile_x: c.tile_x,
          tile_y: c.tile_y,
          population: c.population,
          owner_id: c.owner_id,
          owner_name: u.username,
          terrain_type: t.terrain_type,
          elevation: t.elevation,
          has_river: t.has_river
        }
      )
      |> Repo.all()

    body = Enum.map(points, fn p ->
      %{
        id: p.id,
        name: p.name,
        is_castle: p.is_castle,
        tile_x: p.tile_x,
        tile_y: p.tile_y,
        population: p.population,
        owner_id: p.owner_id,
        owner_name: p.owner_name,
        terrain_type: p.terrain_type,
        elevation: p.elevation,
        has_river: p.has_river
      }
    end)

    send_resp(conn, 200, Jason.encode!(body))
  end

  # --- Gestion des workers Oban ---

  # Statistiques par état et par queue
  get "/workers/stats" do
    # Comptage par état
    states = ~w(available scheduled executing completed retryable discarded cancelled)
    counts_by_state =
      Enum.map(states, fn state ->
        count =
          from(j in "oban_jobs", where: j.state == ^state, select: count())
          |> Repo.one()
        {state, count}
      end)
      |> Map.new()

    # Comptage par queue
    counts_by_queue =
      from(j in "oban_jobs",
        group_by: j.queue,
        select: {j.queue, count()}
      )
      |> Repo.all()
      |> Map.new()

    send_resp(conn, 200, Jason.encode!(%{
      by_state: counts_by_state,
      by_queue: counts_by_queue
    }))
  end

  # Liste paginée des jobs avec filtres
  get "/workers/jobs" do
    page = parse_int_param(conn.params["page"], 1)
    per_page = parse_int_param(conn.params["per_page"], 50) |> min(200)
    offset = (page - 1) * per_page
    state_filter = conn.params["state"]
    queue_filter = conn.params["queue"]
    worker_filter = conn.params["worker"]

    base_query = from(j in "oban_jobs",
      order_by: [desc: j.id],
      limit: ^per_page,
      offset: ^offset,
      select: %{
        id: j.id,
        state: j.state,
        queue: j.queue,
        worker: j.worker,
        args: j.args,
        attempt: j.attempt,
        max_attempts: j.max_attempts,
        errors: j.errors,
        inserted_at: j.inserted_at,
        attempted_at: j.attempted_at,
        completed_at: j.completed_at,
        scheduled_at: j.scheduled_at
      }
    )

    query =
      base_query
      |> maybe_filter_state(state_filter)
      |> maybe_filter_queue(queue_filter)
      |> maybe_filter_worker(worker_filter)

    jobs = Repo.all(query)

    # Total pour la pagination (avec les mêmes filtres)
    count_query = from(j in "oban_jobs", select: count())
      |> maybe_filter_state(state_filter)
      |> maybe_filter_queue(queue_filter)
      |> maybe_filter_worker(worker_filter)
    total = Repo.one(count_query)

    send_resp(conn, 200, Jason.encode!(%{jobs: jobs, total: total, page: page, per_page: per_page}))
  end

  # Détail d'un job spécifique
  get "/workers/jobs/:job_id" do
    with {:ok, jid} <- parse_positive_int(job_id) do
      case Repo.one(from j in "oban_jobs",
        where: j.id == ^jid,
        select: %{
          id: j.id, state: j.state, queue: j.queue, worker: j.worker,
          args: j.args, attempt: j.attempt, max_attempts: j.max_attempts,
          errors: j.errors, meta: j.meta, tags: j.tags,
          inserted_at: j.inserted_at, attempted_at: j.attempted_at,
          completed_at: j.completed_at, scheduled_at: j.scheduled_at
        }
      ) do
        nil -> send_resp(conn, 404, Jason.encode!(%{error: "job_not_found"}))
        job -> send_resp(conn, 200, Jason.encode!(job))
      end
    else
      _ -> send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  # Annuler un job (le passer à "cancelled")
  post "/workers/jobs/:job_id/cancel" do
    with {:ok, jid} <- parse_positive_int(job_id) do
      case Oban.cancel_job(jid) do
        :ok -> send_resp(conn, 200, Jason.encode!(%{status: "cancelled"}))
        {:error, reason} -> send_resp(conn, 400, Jason.encode!(%{error: inspect(reason)}))
      end
    else
      _ -> send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  # Relancer un job (retry)
  post "/workers/jobs/:job_id/retry" do
    with {:ok, jid} <- parse_positive_int(job_id) do
      case Oban.retry_job(jid) do
        :ok -> send_resp(conn, 200, Jason.encode!(%{status: "retried"}))
        {:error, reason} -> send_resp(conn, 400, Jason.encode!(%{error: inspect(reason)}))
      end
    else
      _ -> send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  # Purger les jobs terminés (completed) ou annulés
  post "/workers/purge" do
    state = conn.body_params["state"] || "completed"
    if state in ["completed", "cancelled", "discarded"] do
      {count, _} = Repo.delete_all(from j in "oban_jobs", where: j.state == ^state)
      send_resp(conn, 200, Jason.encode!(%{status: "purged", count: count}))
    else
      send_resp(conn, 400, Jason.encode!(%{error: "invalid_state"}))
    end
  end

  # Pause / reprise d'une queue
  post "/workers/queues/:queue_name/pause" do
    try do
      Oban.pause_queue(queue: String.to_existing_atom(queue_name))
      send_resp(conn, 200, Jason.encode!(%{status: "paused", queue: queue_name}))
    rescue
      ArgumentError -> send_resp(conn, 400, Jason.encode!(%{error: "unknown_queue"}))
    end
  end

  post "/workers/queues/:queue_name/resume" do
    try do
      Oban.resume_queue(queue: String.to_existing_atom(queue_name))
      send_resp(conn, 200, Jason.encode!(%{status: "resumed", queue: queue_name}))
    rescue
      ArgumentError -> send_resp(conn, 400, Jason.encode!(%{error: "unknown_queue"}))
    end
  end

  match _ do
    send_resp(conn, 404, Jason.encode!(%{error: "not_found"}))
  end

  # --- Helpers privés ---

  defp serialize_castle(castle) do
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
      resources: castle.resources,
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

  defp parse_int_param(nil, default), do: default

  defp parse_int_param(value, default) when is_binary(value) do
    case Integer.parse(value) do
      {int, ""} when int > 0 -> int
      _ -> default
    end
  end

  defp parse_int_param(value, _default) when is_integer(value) and value > 0, do: value
  defp parse_int_param(_, default), do: default

  # Filtres dynamiques pour les requêtes workers
  defp maybe_filter_state(query, nil), do: query
  defp maybe_filter_state(query, ""), do: query
  defp maybe_filter_state(query, state) when is_binary(state) do
    from(j in query, where: j.state == ^state)
  end

  defp maybe_filter_queue(query, nil), do: query
  defp maybe_filter_queue(query, ""), do: query
  defp maybe_filter_queue(query, queue) when is_binary(queue) do
    from(j in query, where: j.queue == ^queue)
  end

  defp maybe_filter_worker(query, nil), do: query
  defp maybe_filter_worker(query, ""), do: query
  defp maybe_filter_worker(query, worker) when is_binary(worker) do
    from(j in query, where: j.worker == ^worker)
  end
end
