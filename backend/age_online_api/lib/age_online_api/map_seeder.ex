defmodule AgeOnlineApi.MapSeeder do
  @moduledoc """
  Seeder pour une grande carte d'archipel medieval.
  Genere une grille de tuiles avec masses terrestres, relief, forets et rivieres.
  """
  alias AgeOnlineApi.{Repo, MapTile}

  @map_width 100
  @map_height 100
  @batch_size 1000

  @islands [
    %{id: "crown-isle", role: "heartland", cx: 51.0, cy: 52.0, rx: 29.0, ry: 25.0, seed: 11.0},
    %{id: "northwatch", role: "frontier", cx: 12.0, cy: 11.0, rx: 11.0, ry: 9.0, seed: 29.0},
    %{id: "ember-teeth", role: "frontier", cx: 88.0, cy: 14.0, rx: 11.0, ry: 9.0, seed: 37.0},
    %{id: "west-reaches", role: "horizon", cx: 4.0, cy: 56.0, rx: 9.0, ry: 10.0, seed: 53.0},
    %{id: "sunken-step", role: "horizon", cx: 90.0, cy: 90.0, rx: 12.0, ry: 10.0, seed: 71.0}
  ]

  @terrain_colors %{
    "plain" => "#8EAA62",
    "forest" => "#3E6B3E",
    "mountain" => "#84745B",
    "water" => "#1E4D6B"
  }

  @doc "Seed la carte complete si vide."
  def seed_map do
    count = Repo.aggregate(MapTile, :count)

    if count == 0 do
      generate_tiles()
      {:ok, "Map seeded successfully"}
    else
      {:ok, "Map already exists"}
    end
  end

  defp generate_tiles do
    now = DateTime.utc_now() |> DateTime.truncate(:second) |> DateTime.to_naive()

    tiles =
      for x <- 0..(@map_width - 1),
          y <- 0..(@map_height - 1) do
        profile = tile_profile(x, y)
        terrain = profile.terrain_type
        elevation = profile.elevation
        has_river = profile.has_river

        %{
          x: x,
          y: y,
          terrain_type: terrain,
          elevation: elevation,
          has_river: has_river,
          color_hex: @terrain_colors[terrain],
          metadata: %{
            island_id: profile.island_id,
            role: profile.role,
            coastal: profile.coastal,
            moisture: profile.moisture
          },
          inserted_at: now,
          updated_at: now
        }
      end

    tiles
    |> Enum.chunk_every(@batch_size)
    |> Enum.each(fn batch ->
      Repo.insert_all(MapTile, batch, returning: false)
    end)
  end

  defp tile_profile(x, y) do
    {island, land_score} = best_island(x, y)
    coastal_noise = harmonic_noise(x, y, island.seed) * 0.24 + harmonic_noise(x * 2, y * 2, island.seed + 9.0) * 0.08
    presence = land_score + coastal_noise

    if presence < 0.08 do
      %{terrain_type: "water", elevation: 0, has_river: false, island_id: nil, role: "sea", coastal: false, moisture: 0.0}
    else
      moisture = normalized_noise(x * 0.9, y * 1.1, island.seed + 17.0)
      ridge = normalized_noise(x * 1.7, y * 1.6, island.seed + 31.0)
      elevation =
        ((presence * 78.0) + ridge * 28.0 + island_bonus(island.role))
        |> round()
        |> clamp_int(8, 100)

      terrain_type =
        cond do
          elevation >= 74 -> "mountain"
          moisture >= 0.6 -> "forest"
          true -> "plain"
        end

      river_band = abs(harmonic_noise(x * 1.25, y * 0.85, island.seed + 47.0))
      has_river = terrain_type != "mountain" and elevation >= 26 and elevation <= 72 and river_band < 0.045

      %{
        terrain_type: terrain_type,
        elevation: elevation,
        has_river: has_river,
        island_id: island.id,
        role: island.role,
        coastal: presence < 0.2,
        moisture: Float.round(moisture, 3)
      }
    end
  end

  defp best_island(x, y) do
    Enum.max_by(@islands, fn island -> island_score(x, y, island) end, fn -> hd(@islands) end)
    |> then(fn island -> {island, island_score(x, y, island)} end)
  end

  defp island_score(x, y, island) do
    dx = (x - island.cx) / island.rx
    dy = (y - island.cy) / island.ry
    base = 1.0 - (dx * dx + dy * dy)
    edge_wobble = harmonic_noise(x * 0.75, y * 0.75, island.seed) * 0.14
    base + edge_wobble
  end

  defp harmonic_noise(x, y, seed) do
    :math.sin((x + seed) * 0.31) * 0.6 +
      :math.cos((y - seed) * 0.27) * 0.4 +
      :math.sin((x + y + seed) * 0.17) * 0.3
  end

  defp normalized_noise(x, y, seed) do
    ((harmonic_noise(x, y, seed) + 1.3) / 2.6)
    |> max(0.0)
    |> min(1.0)
  end

  defp island_bonus("heartland"), do: 14
  defp island_bonus("frontier"), do: 6
  defp island_bonus(_role), do: 2

  defp clamp_int(value, min, _max) when value < min, do: min
  defp clamp_int(value, _min, maximum) when value > maximum, do: maximum
  defp clamp_int(value, _min, _max), do: value
end
