defmodule AgeOnlineApi.Repo.Migrations.AddResearchToUsers do
  use Ecto.Migration

  def change do
    alter table(:users) do
      # Liste des identifiants de nœuds maîtrisés, stockée comme tableau text[]
      add :researched_nodes, {:array, :string}, default: [], null: false
      # Points de recherche disponibles (initialisés à 200 pour les nouveaux joueurs)
      add :research_points, :integer, default: 200, null: false
    end
  end
end
