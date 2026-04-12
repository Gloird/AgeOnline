# Script de seed pour initialiser la carte.
# Exécuté via: mix run priv/repo/seeds.exs
alias AgeOnlineApi.MapSeeder

case MapSeeder.seed_map() do
  {:ok, message} ->
    IO.puts("✓ #{message}")
  {:error, reason} ->
    IO.puts("✗ Map seeding failed: #{inspect(reason)}")
    raise "Map seeding error: #{inspect(reason)}"
end
