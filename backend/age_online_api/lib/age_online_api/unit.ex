defmodule AgeOnlineApi.Unit do
  @moduledoc """
  Schéma représentant des unités formées par un château.

  `unit_type` identifie le type (ex: archer, piquier), `quantity` le nombre.
  """
  use Ecto.Schema
  import Ecto.Changeset

  schema "units" do
    field :unit_type, :string
    field :quantity, :integer, default: 1
    belongs_to :castle, AgeOnlineApi.Castle
    timestamps()
  end

  @doc "Changeset pour une unité (création / validation)."
  def changeset(unit, attrs) do
    unit
    |> cast(attrs, [:unit_type, :quantity, :castle_id])
    |> validate_required([:unit_type, :castle_id])
  end
end
