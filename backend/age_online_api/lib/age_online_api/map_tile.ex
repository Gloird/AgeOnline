defmodule AgeOnlineApi.MapTile do
  @moduledoc """
  Représente une case (tile) de la carte Cassini (France).

  Champs principaux :
  - `x`,`y` : coordonnées de la grille,
  - `terrain_type` : plain|forest|mountain|water,
  - `elevation` : 0-100 (relief),
  - `has_river` : booléen, présence de fleuve/rivière,
  - `color_hex` : couleur Cassini,
  - `owner_id` : référence vers le joueur possesseur (optionnel).
  """
  use Ecto.Schema
  import Ecto.Changeset

  schema "map_tiles" do
    field :x, :integer
    field :y, :integer
    field :terrain_type, :string, default: "plain"
    field :elevation, :integer, default: 0
    field :has_river, :boolean, default: false
    field :color_hex, :string, default: "#90EE90"
    field :metadata, :map, default: %{}
    belongs_to :owner, AgeOnlineApi.User
    timestamps()
  end

  @doc "Changeset pour créer/mettre à jour une tile de carte."
  def changeset(tile, attrs) do
    tile
    |> cast(attrs, [:x, :y, :terrain_type, :elevation, :has_river, :color_hex, :metadata, :owner_id])
    |> validate_required([:x, :y])
  end
end
