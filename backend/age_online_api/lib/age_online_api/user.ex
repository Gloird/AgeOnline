defmodule AgeOnlineApi.User do
  @moduledoc """
  Schéma Ecto représentant un utilisateur.

  Le mot de passe est stocké sous forme de hash (Argon2). Ne stockez jamais
  de mots de passe en clair.
  """
  use Ecto.Schema
  import Ecto.Changeset

  schema "users" do
    field :username, :string
    field :password_hash, :string
    field :level, :integer, default: 1
    field :influence, :integer, default: 0
    field :faith, :integer, default: 0
    field :gold, :integer, default: 0
    field :role, :string, default: "player"
    field :researched_nodes, {:array, :string}, default: []
    field :research_points, :integer, default: 200
    # Système de niveaux et objectifs
    field :xp, :integer, default: 0
    field :objectives_completed, {:array, :string}, default: []
    field :battles_won, :integer, default: 0
    field :battles_defended, :integer, default: 0
    field :liberations_done, :integer, default: 0
    has_many :villages, AgeOnlineApi.Castle, foreign_key: :owner_id
    has_many :tiles, AgeOnlineApi.MapTile, foreign_key: :owner_id
    timestamps()
  end

  @doc "Changeset utilisé lors de la création ou modification d'un utilisateur."
  def changeset(user, attrs) do
    user
    |> cast(attrs, [
      :username, :password_hash, :level, :influence, :faith, :gold, :role,
      :researched_nodes, :research_points,
      :xp, :objectives_completed, :battles_won, :battles_defended, :liberations_done
    ])
    |> validate_required([:username, :password_hash])
    |> validate_inclusion(:role, ["player", "admin"])
    |> unique_constraint(:username)
  end
end
