defmodule AgeOnlineApi.Repo.Migrations.AddProgressionToUsers do
  use Ecto.Migration

  def change do
    alter table(:users) do
      # XP total accumulé (calcul du niveau)
      add :xp, :integer, default: 0, null: false
      # Identifiants des objectifs complétés
      add :objectives_completed, {:array, :string}, default: []
      # Statistiques de combat et libération (conditions des jalons)
      add :battles_won, :integer, default: 0, null: false
      add :battles_defended, :integer, default: 0, null: false
      add :liberations_done, :integer, default: 0, null: false
    end
  end
end
