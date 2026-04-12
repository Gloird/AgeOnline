defmodule AgeOnlineApi.Repo.Migrations.CreateCastles do
  use Ecto.Migration

  def change do
    create table(:castles) do
      add :owner_id, references(:users, on_delete: :delete_all), null: false
      add :name, :string, null: false
      add :resources, :map, default: fragment("'{}'::jsonb")
      add :buildings, :map, default: fragment("'{}'::jsonb")
      timestamps()
    end

    create index(:castles, [:owner_id])
  end
end
