defmodule AgeOnlineApi.Repo.Migrations.AddUserRole do
  use Ecto.Migration

  def change do
    alter table(:users) do
      add :role, :string, default: "player", null: false
    end

    # Index pour filtrer rapidement les admins
    create index(:users, [:role])
  end
end
