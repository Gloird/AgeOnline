ExUnit.start()

{:ok, _} = Application.ensure_all_started(:age_online_api)

Ecto.Adapters.SQL.Sandbox.mode(AgeOnlineApi.Repo, {:shared, self()})

# Seed la carte pour les tests (une seule fois)
case AgeOnlineApi.MapSeeder.seed_map() do
  {:ok, _msg} -> :ok
  {:error, _msg} -> :ok
end
