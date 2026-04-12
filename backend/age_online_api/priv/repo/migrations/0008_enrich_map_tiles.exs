defmodule AgeOnlineApi.Repo.Migrations.EnrichMapTiles do
  use Ecto.Migration

  def change do
    alter table(:map_tiles) do
      add :terrain_type, :string, default: "plain", null: false
      add :elevation, :integer, default: 0, null: false
      add :has_river, :boolean, default: false, null: false
      add :color_hex, :string, default: "#90EE90", null: false
    end
  end
end
