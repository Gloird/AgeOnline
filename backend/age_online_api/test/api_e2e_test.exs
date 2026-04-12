defmodule AgeOnlineApi.ApiE2ETest do
  use ExUnit.Case, async: false

  import Plug.Test
  import Plug.Conn, only: [put_req_header: 3]

  alias AgeOnlineApi.Router
  alias AgeOnlineApi.Repo

  setup do
    :ok = Ecto.Adapters.SQL.Sandbox.checkout(Repo)
    Ecto.Adapters.SQL.Sandbox.mode(Repo, {:shared, self()})
    :ok
  end

  test "register -> login -> create castle -> list castles" do
    username = "e2e_#{System.unique_integer([:positive])}"

    register =
      request(:post, "/auth/register", %{
        "username" => username,
        "password" => "secret123"
      })

    assert register.status == 201
    assert decode_json(register.resp_body)["status"] == "ok"

    login =
      request(:post, "/auth/login", %{
        "username" => username,
        "password" => "secret123"
      })

    assert login.status == 200
    token = decode_json(login.resp_body)["token"]
    assert is_binary(token)
    assert byte_size(token) > 20

    create =
      request(:post, "/castles", %{"name" => "MonChateau"}, [
        {"authorization", "Bearer #{token}"}
      ])

    assert create.status == 201
    created = decode_json(create.resp_body)
    assert created["name"] == "MonChateau"
    assert is_integer(created["id"])

    list = request(:get, "/castles", nil, [{"authorization", "Bearer #{token}"}])
    assert list.status == 200

    castles = decode_json(list.resp_body)
    assert is_list(castles)
    assert Enum.any?(castles, fn c -> c["id"] == created["id"] end)
  end

  test "login refuses invalid credentials" do
    username = "e2e_bad_#{System.unique_integer([:positive])}"

    _register =
      request(:post, "/auth/register", %{
        "username" => username,
        "password" => "secret123"
      })

    login =
      request(:post, "/auth/login", %{
        "username" => username,
        "password" => "wrong-password"
      })

    assert login.status == 401
    assert decode_json(login.resp_body)["error"] == "invalid_credentials"
  end

  defp request(method, path, body, headers \\ []) do
    encoded = if is_map(body), do: Jason.encode!(body), else: ""

    conn =
      conn(method, path, encoded)
      |> put_req_header("content-type", "application/json")
      |> put_headers(headers)

    Router.call(conn, [])
  end

  defp put_headers(conn, headers) do
    Enum.reduce(headers, conn, fn {key, value}, acc ->
      put_req_header(acc, key, value)
    end)
  end

  defp decode_json(body), do: Jason.decode!(body)
end
