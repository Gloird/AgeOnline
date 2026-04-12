defmodule AgeOnlineApi.Plugs.AuthPlug do
  @moduledoc """
  Plug d'authentification JWT.

  Vérifie le header Authorization: Bearer <token> et injecte les claims
  dans la connexion via `conn.assigns[:current_user_id]` et `conn.assigns[:user_role]`.
  """
  import Plug.Conn
  @behaviour Plug

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, _opts) do
    with ["Bearer " <> token] <- get_req_header(conn, "authorization"),
         {:ok, claims} <- AgeOnlineApi.Auth.verify_token(token) do
      user_sub = claims["sub"]
      user_id = if is_binary(user_sub), do: String.to_integer(user_sub), else: user_sub
      role = claims["role"] || "player"

      conn
      |> assign(:current_user_id, user_id)
      |> assign(:user_role, role)
    else
      _ ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(401, Jason.encode!(%{error: "unauthorized"}))
        |> halt()
    end
  end
end
