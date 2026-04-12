defmodule AgeOnlineApi.Repo.Migrations.AddPlayerProgression do
  use Ecto.Migration

  def change do
    alter table(:users) do
      add :level, :integer, default: 1, null: false
      add :influence, :integer, default: 0, null: false
      add :faith, :integer, default: 0, null: false
    end
  end
end
