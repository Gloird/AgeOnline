defmodule AgeOnlineApi.Castle do
  @moduledoc """
  Schéma représentant un village/château.

  - `population` : nombre d'habitants,
  - `influence_pts` : influence local au village,
  - `faith` : foi locale,
  - `is_castle` : booléen, true si promu en château,
  - `tile_x`, `tile_y` : position sur la carte,
  - `resources` : carte des ressources (wood/stone/gold),
  - `buildings` : représentation simple des bâtiments et niveaux,
  - `owner_id` : référence vers l'utilisateur propriétaire.
  """
  use Ecto.Schema
  import Ecto.Changeset

  schema "castles" do
    field :name, :string
    field :population, :integer, default: 100
    field :influence_pts, :integer, default: 0
    field :faith, :integer, default: 0
    field :is_castle, :boolean, default: false
    field :tile_x, :integer
    field :tile_y, :integer
    field :resources, :map, default: %{}
    field :buildings, :map, default: %{}
    belongs_to :owner, AgeOnlineApi.User
    timestamps()
  end

  @doc "Changeset pour créer / mettre à jour un village/château."
  def changeset(castle, attrs) do
    castle
    |> cast(attrs, [:name, :population, :influence_pts, :faith, :is_castle, :tile_x, :tile_y, :resources, :buildings, :owner_id])
    |> validate_required([:name, :owner_id])
  end
end
