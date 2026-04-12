defmodule AgeOnlineApi.Plugs.AdminAuthPlug do
  @moduledoc """
  Plug de vérification du rôle administrateur.

  Doit être utilisé APRÈS `AuthPlug`. Vérifie que `conn.assigns[:user_role]`
  est bien "admin". Sinon, renvoie 403 Forbidden.
  """
  import Plug.Conn
  @behaviour Plug

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, _opts) do
    if conn.assigns[:user_role] == "admin" do
      conn
    else
      conn
      |> put_resp_content_type("application/json")
      |> send_resp(403, Jason.encode!(%{error: "forbidden"}))
      |> halt()
    end
  end
end
