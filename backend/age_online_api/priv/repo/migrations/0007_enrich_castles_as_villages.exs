defmodule AgeOnlineApi.Repo.Migrations.EnrichCastlesAsVillages do
  use Ecto.Migration

  def change do
    alter table(:castles) do
      add :population, :integer, default: 100, null: false
      add :influence_pts, :integer, default: 0, null: false
      add :faith, :integer, default: 0, null: false
      add :is_castle, :boolean, default: false, null: false
      add :tile_x, :integer
      add :tile_y, :integer
    end
  end
end
