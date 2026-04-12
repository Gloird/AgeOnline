defmodule AgeOnlineApi.Repo.Migrations.CreateUnits do
  use Ecto.Migration

  def change do
    create table(:units) do
      add :castle_id, references(:castles, on_delete: :delete_all), null: false
      add :unit_type, :string, null: false
      add :quantity, :integer, default: 1
      timestamps()
    end

    create index(:units, [:castle_id])
  end
end
