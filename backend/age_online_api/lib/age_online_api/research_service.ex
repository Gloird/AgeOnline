defmodule AgeOnlineApi.ResearchService do
  @moduledoc """
  Service gérant l'arbre de recherche des joueurs.

  La définition des nœuds (prérequis, coûts) est la source de vérité côté serveur.
  Le frontend ne peut débloquer un nœud que si les conditions sont vérifiées ici.
  """

  alias AgeOnlineApi.{Repo, User}

  # --- Définition autoritaire des nœuds ---
  # Format : {node_id, cost, prerequisites}
  @nodes [
    # Militaire
    {"basic_training",  50,  []},
    {"archery",         80,  ["basic_training"]},
    {"iron_weapons",    80,  ["basic_training"]},
    {"siege_workshop",  100, ["basic_training"]},
    {"longbow",         120, ["archery"]},
    {"crossbow",        120, ["archery"]},
    {"cavalry",         150, ["iron_weapons"]},
    {"heavy_armor",     130, ["iron_weapons"]},
    {"catapults",       200, ["siege_workshop"]},
    {"knights",         250, ["cavalry", "heavy_armor"]},
    {"trebuchets",      350, ["catapults"]},
    # Ressources
    {"agriculture",       50,  []},
    {"woodworking",       50,  []},
    {"stone_masonry",     50,  []},
    {"irrigation",        90,  ["agriculture"]},
    {"granary_upgrade",   80,  ["agriculture"]},
    {"advanced_sawmill",  90,  ["woodworking"]},
    {"charcoal",          80,  ["woodworking"]},
    {"advanced_quarry",   90,  ["stone_masonry"]},
    {"storage_expansion", 80,  ["stone_masonry"]},
    {"advanced_farming",  150, ["irrigation"]},
    {"commerce",          120, ["granary_upgrade", "advanced_sawmill"]},
    {"market_network",    200, ["commerce"]},
    # Diplomatie
    {"honor_system",     60,  []},
    {"noble_house",      100, []},
    {"rank_advancement", 90,  ["honor_system"]},
    {"alliance",         120, ["noble_house"]},
    {"declare_war",      120, ["noble_house"]},
    {"honor_guard",      150, ["rank_advancement"]},
    {"embassy",          180, ["alliance"]},
    {"mercenaries",      160, ["declare_war"]},
    {"suzerainty",       300, ["embassy", "mercenaries"]},
    # Sciences
    {"cartography",       60,  []},
    {"engineering",       60,  []},
    {"medicine",          60,  []},
    {"navigation",        100, ["cartography"]},
    {"castle_design",     110, ["engineering"]},
    {"alchemy",           100, ["medicine"]},
    {"exploration",       150, ["navigation"]},
    {"siege_defense",     160, ["castle_design"]},
    {"plague_resistance", 140, ["alchemy"]}
  ]

  # Index de recherche rapide par ID
  @nodes_by_id Map.new(@nodes, fn {id, cost, prereqs} -> {id, %{cost: cost, prerequisites: prereqs}} end)

  @doc "Retourne l'état de recherche d'un joueur : {researched_nodes, research_points}."
  def get_research(user_id) do
    case Repo.get(User, user_id) do
      nil ->
        {:error, :user_not_found}

      user ->
        {:ok, %{
          researched_nodes: user.researched_nodes || [],
          research_points: user.research_points || 200
        }}
    end
  end

  @doc """
  Tente de débloquer le nœud `node_id` pour l'utilisateur `user_id`.

  Retourne `{:ok, %{researched_nodes, research_points}}` ou `{:error, raison}`.
  """
  def unlock_node(user_id, node_id) do
    with {:node, node_def} when not is_nil(node_def) <- {:node, Map.get(@nodes_by_id, node_id)},
         {:user, %User{} = user} <- {:user, Repo.get(User, user_id)},
         {:not_already} <- check_not_already_researched(user.researched_nodes, node_id),
         {:prereqs} <- check_prerequisites(user.researched_nodes, node_def.prerequisites),
         {:points} <- check_points(user.research_points, node_def.cost) do

      new_nodes = (user.researched_nodes || []) ++ [node_id]
      new_points = (user.research_points || 200) - node_def.cost

      changeset = User.changeset(user, %{
        researched_nodes: new_nodes,
        research_points: new_points
      })

      case Repo.update(changeset) do
        {:ok, updated} ->
          {:ok, %{
            researched_nodes: updated.researched_nodes,
            research_points: updated.research_points
          }}

        {:error, _} ->
          {:error, :update_failed}
      end
    else
      {:node, nil} -> {:error, :unknown_node}
      {:user, nil} -> {:error, :user_not_found}
      {:not_already} -> {:error, :already_researched}
      {:prereqs}    -> {:error, :prerequisites_not_met}
      {:points}     -> {:error, :insufficient_points}
    end
  end

  # --- Fonctions de validation privées ---

  defp check_not_already_researched(researched, node_id) do
    if node_id in (researched || []), do: :already_done, else: {:not_already}
  end

  defp check_prerequisites(researched, prerequisites) do
    all_met = Enum.all?(prerequisites, fn p -> p in (researched || []) end)
    if all_met, do: {:prereqs}, else: :prereqs_missing
  end

  defp check_points(current_points, cost) do
    if (current_points || 0) >= cost, do: {:points}, else: :not_enough
  end
end
