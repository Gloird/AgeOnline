defmodule AgeOnlineApi.Router do
  @moduledoc """
  Router HTTP principal.

  Délègue les requêtes vers les sous-routers :
  - /auth/*           : authentification publique (login, register)
  - /api/player/*     : endpoints joueur (JWT requis)
  - /api/admin/*      : endpoints admin (JWT + rôle admin requis)
  - /map/*            : endpoints publics de la carte
  """

  use Plug.Router

  # CORS avant tout routage pour répondre aux preflight OPTIONS
  plug AgeOnlineApi.Plugs.CorsPlug
  plug :match
  plug Plug.Parsers, parsers: [:json], json_decoder: Jason
  plug :dispatch

  # --- Authentification publique ---

  post "/auth/register" do
    with {:ok, username} <- required_string(conn.body_params, "username"),
         {:ok, password} <- required_string(conn.body_params, "password") do
      case AgeOnlineApi.Auth.register_user(username, password) do
        {:ok, _user} ->
          send_resp(conn, 201, Jason.encode!(%{status: "ok"}))

        {:error, reason} ->
          send_resp(conn, 400, Jason.encode!(%{error: reason}))
      end
    else
      _ ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  post "/auth/login" do
    with {:ok, username} <- required_string(conn.body_params, "username"),
         {:ok, password} <- required_string(conn.body_params, "password") do
      case AgeOnlineApi.Auth.authenticate_user(username, password) do
        {:ok, token} ->
          send_resp(conn, 200, Jason.encode!(%{token: token}))

        {:error, reason} ->
          send_resp(conn, 401, Jason.encode!(%{error: reason}))
      end
    else
      _ ->
        send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
    end
  end

  # --- Endpoints publics de la carte ---

  get "/map/tiles" do
    alias AgeOnlineApi.MapTile
    import Ecto.Query

    x_min = parse_int_param(conn.params["x_min"], 0)
    x_max = parse_int_param(conn.params["x_max"], 100)
    y_min = parse_int_param(conn.params["y_min"], 0)
    y_max = parse_int_param(conn.params["y_max"], 100)

    tiles =
      (from t in MapTile,
       where: t.x >= ^x_min and t.x <= ^x_max and t.y >= ^y_min and t.y <= ^y_max)
      |> AgeOnlineApi.Repo.all()

    body =
      Enum.map(tiles, fn t ->
        %{
          x: t.x,
          y: t.y,
          terrain_type: t.terrain_type,
          elevation: t.elevation,
          has_river: t.has_river,
          color_hex: t.color_hex,
          owner_id: t.owner_id
        }
      end)

    send_resp(conn, 200, Jason.encode!(body))
  end

  get "/map/points" do
    alias AgeOnlineApi.{Castle, MapTile}
    import Ecto.Query

    limit =
      case Integer.parse(conn.params["limit"] || "3000") do
        {value, ""} when value > 0 and value <= 5000 -> value
        _ -> 3000
      end

    points =
      (from c in Castle,
       where: not is_nil(c.tile_x) and not is_nil(c.tile_y),
       left_join: t in MapTile,
       on: t.x == c.tile_x and t.y == c.tile_y,
       order_by: [desc: c.inserted_at, desc: c.id],
       distinct: [c.tile_x, c.tile_y],
       select: %{
         id: c.id,
         name: c.name,
         is_castle: c.is_castle,
         tile_x: c.tile_x,
         tile_y: c.tile_y,
         terrain_type: t.terrain_type,
         elevation: t.elevation,
         has_river: t.has_river
       },
       limit: ^limit)
      |> AgeOnlineApi.Repo.all()

    body =
      Enum.map(points, fn point ->
        type = if point.is_castle, do: "castle", else: "village"
        importance = point_importance(point, type)

        %{
          id: "domain-#{point.id}",
          name: point.name,
          type: type,
          terrain: point_terrain(point),
          archetype: point_archetype(type, point),
          tile_x: point.tile_x,
          tile_y: point.tile_y,
          importance: importance,
          captureable: true
        }
      end)

    send_resp(conn, 200, Jason.encode!(body))
  end

  # --- Délégation vers le PlayerRouter (JWT requis) ---

  forward "/api/player", to: AgeOnlineApi.Routers.PlayerRouter

  # --- Délégation vers l'AdminRouter (JWT + admin requis) ---

  forward "/api/admin", to: AgeOnlineApi.Routers.AdminRouter

  # --- Rétrocompatibilité anciennes routes joueur ---

  get "/player/me" do
    forward_to_player(conn, "GET", "/me")
  end

  get "/castles" do
    forward_to_player(conn, "GET", "/castles")
  end

  post "/castles" do
    forward_to_player(conn, "POST", "/castles")
  end

  post "/castles/:id/recruit" do
    forward_to_player(conn, "POST", "/castles/#{id}/recruit")
  end

  put "/villages/:id/promote" do
    forward_to_player(conn, "PUT", "/villages/#{id}/promote")
  end

  post "/villages/:id/capture" do
    forward_to_player(conn, "POST", "/villages/#{id}/capture")
  end

  # --- OPTIONS et 404 ---

  options _ do
    send_resp(conn, 204, "")
  end

  match _ do
    send_resp(conn, 404, Jason.encode!(%{error: "not_found"}))
  end

  # --- Helpers privés ---

  defp forward_to_player(conn, _method, path) do
    # Authentifier puis déléguer au PlayerRouter
    case AgeOnlineApi.Plugs.AuthPlug.call(conn, []) do
      %Plug.Conn{halted: true} = halted_conn -> halted_conn
      authed_conn ->
        authed_conn
        |> Map.put(:path_info, String.split(String.trim_leading(path, "/"), "/"))
        |> AgeOnlineApi.Routers.PlayerRouter.call(AgeOnlineApi.Routers.PlayerRouter.init([]))
    end
  end

  defp required_string(params, key) when is_map(params) do
    case Map.get(params, key) do
      value when is_binary(value) and value != "" -> {:ok, value}
      _ -> :error
    end
  end

  defp required_string(_, _), do: :error

  defp parse_int_param(nil, default), do: default

  defp parse_int_param(value, default) when is_binary(value) do
    case Integer.parse(value) do
      {int, ""} when int >= 0 -> int
      _ -> default
    end
  end

  defp parse_int_param(_, default), do: default

  defp point_importance(point, "castle") do
    cond do
      point.elevation >= 82 -> 3
      point.has_river -> 3
      true -> 2
    end
  end

  defp point_importance(point, "village") do
    cond do
      point.has_river -> 2
      point.terrain_type == "forest" and point.elevation >= 58 -> 2
      true -> 1
    end
  end

  defp point_terrain(point) do
    cond do
      point.has_river -> "river"
      point.elevation >= 70 -> "highland"
      point.terrain_type == "forest" -> "forest"
      true -> "plain"
    end
  end

  defp point_archetype(type, point) do
    terrain = point_terrain(point)

    cond do
      type == "castle" and terrain == "highland" -> "citadelle de hauteur"
      type == "castle" and terrain == "river" -> "fort fluvial"
      type == "castle" -> "bastion regional"
      type == "village" and terrain == "forest" -> "village forestier"
      type == "village" and terrain == "river" -> "bourg de rive"
      type == "village" and terrain == "highland" -> "hameau de colline"
      true -> "bourg de plaine"
    end
  end
end
