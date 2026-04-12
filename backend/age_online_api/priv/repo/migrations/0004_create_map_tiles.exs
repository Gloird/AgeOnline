defmodule AgeOnlineApi.Repo.Migrations.CreateMapTiles do
  use Ecto.Migration

  def change do
    create table(:map_tiles) do
      add :x, :integer, null: false
      add :y, :integer, null: false
      add :metadata, :map, default: fragment("'{}'::jsonb")
      add :owner_id, references(:users, on_delete: :nilify_all)
      timestamps()
    end

    create unique_index(:map_tiles, [:x, :y])
    create index(:map_tiles, [:owner_id])
  end
end
