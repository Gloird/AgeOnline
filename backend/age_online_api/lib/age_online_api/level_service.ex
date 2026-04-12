defmodule AgeOnlineApi.LevelService do
  @moduledoc """
  Gestion du système de niveaux (1-100) et des objectifs de progression.

  ## Formule XP
  L'XP nécessaire pour passer du niveau `n` au niveau `n+1` est :
      round(100 × n^1.8)
  Cela rend la progression de plus en plus difficile (niveau 10 → 1 585 XP,
  niveau 50 → 23 208 XP, niveau 99 → 61 920 XP).

  ## Points de recherche par niveau
  Chaque passage de niveau octroie : `10 + n × 2` points de recherche.

  ## Jalons (milestone objectives)
  Certains niveaux sont verrouillés jusqu'à ce qu'un objectif spécifique
  soit accompli. Sans cela, le niveau effectif est plafonné en dessous
  du seuil du jalon.

  ## Sources d'XP disponibles
  - `:building_constructed` — 15 XP
  - `:village_promoted`     — 100 XP
  - `:territory_captured`   — 60 XP
  - `:battle_won`           — 50 XP
  - `:battle_defended`      — 40 XP
  - `:village_liberated`    — 75 XP
  - `:event_completed`      — 30 XP
  - `:population_healed`    — 20 XP
  """

  import Ecto.Query, only: [from: 2]

  alias AgeOnlineApi.{Repo, User, Castle}

  @max_level 100

  # ── Formule XP ───────────────────────────────────────────────────────────

  @doc "XP nécessaire pour passer du niveau `n` au niveau `n+1`."
  def xp_for_level(n) when is_integer(n) and n >= 1 and n < @max_level do
    round(100 * :math.pow(n, 1.8))
  end

  def xp_for_level(_), do: 0

  @doc "XP total cumulé pour atteindre le niveau `n` (depuis le niveau 1)."
  def total_xp_for_level(1), do: 0

  def total_xp_for_level(n) when is_integer(n) and n > 1 and n <= @max_level do
    Enum.reduce(1..(n - 1), 0, fn lvl, acc -> acc + xp_for_level(lvl) end)
  end

  @doc "Niveau naturel calculé depuis `xp` total (sans jalons)."
  def level_from_xp(xp) when xp >= 0 do
    natural_level(xp, 1)
  end

  defp natural_level(_xp, @max_level), do: @max_level

  defp natural_level(xp, lvl) do
    if xp >= total_xp_for_level(lvl + 1) do
      natural_level(xp, lvl + 1)
    else
      lvl
    end
  end

  @doc "Points de recherche octroyés lors du passage au niveau `n+1`."
  def rp_for_level_up(n) when is_integer(n) and n >= 1 and n < @max_level do
    10 + n * 2
  end

  def rp_for_level_up(_), do: 0

  # ── Définition des objectifs ─────────────────────────────────────────────

  # type :progress  → récompense XP sans bloquer la progression
  # type :milestone → requis pour franchir le niveau `milestone_level`
  @objectives [
    %{
      id: "first_building",
      xp: 50,
      type: :progress,
      milestone_level: nil,
      description_key: "progression.objectives.first_building"
    },
    %{
      id: "pop_500",
      xp: 100,
      type: :progress,
      milestone_level: nil,
      description_key: "progression.objectives.pop_500"
    },
    %{
      id: "expand_territory",
      xp: 100,
      type: :progress,
      milestone_level: nil,
      description_key: "progression.objectives.expand_territory"
    },
    %{
      id: "win_first_battle",
      xp: 150,
      type: :progress,
      milestone_level: nil,
      description_key: "progression.objectives.win_first_battle"
    },
    %{
      id: "first_defense",
      xp: 150,
      type: :progress,
      milestone_level: nil,
      description_key: "progression.objectives.first_defense"
    },
    %{
      id: "first_liberation",
      xp: 100,
      type: :progress,
      milestone_level: nil,
      description_key: "progression.objectives.first_liberation"
    },
    %{
      id: "pop_1000",
      xp: 200,
      type: :progress,
      milestone_level: nil,
      description_key: "progression.objectives.pop_1000"
    },
    %{
      id: "play_7_days",
      xp: 200,
      type: :milestone,
      milestone_level: 10,
      description_key: "progression.objectives.play_7_days"
    },
    %{
      id: "first_castle",
      xp: 200,
      type: :milestone,
      milestone_level: 20,
      description_key: "progression.objectives.first_castle"
    },
    %{
      id: "win_5_battles",
      xp: 300,
      type: :milestone,
      milestone_level: 30,
      description_key: "progression.objectives.win_5_battles"
    },
    %{
      id: "liberate_5_villages",
      xp: 500,
      type: :milestone,
      milestone_level: 50,
      description_key: "progression.objectives.liberate_5_villages"
    },
    %{
      id: "control_5_villages",
      xp: 400,
      type: :milestone,
      milestone_level: 75,
      description_key: "progression.objectives.control_5_villages"
    }
  ]

  @doc "Retourne la liste complète des objectifs."
  def list_objectives, do: @objectives

  # ── Jalons ───────────────────────────────────────────────────────────────

  @doc """
  Calcule le niveau effectif en appliquant les verrous jalons.

  Si le premier jalon non complété a `milestone_level = M`, le niveau
  effectif est plafonné à `M - 1` même si l'XP permettrait de monter plus haut.
  """
  def effective_level(natural_level, completed_objectives) do
    milestones =
      @objectives
      |> Enum.filter(fn obj -> obj.type == :milestone and not is_nil(obj.milestone_level) end)
      |> Enum.sort_by(fn obj -> obj.milestone_level end)

    # Premier jalon non complété situé sous le niveau naturel
    case Enum.find(milestones, fn obj ->
           obj.milestone_level <= natural_level and obj.id not in completed_objectives
         end) do
      nil -> natural_level
      obj -> obj.milestone_level - 1
    end
  end

  # ── Sources d'XP ─────────────────────────────────────────────────────────

  @xp_sources %{
    building_constructed: 15,
    village_promoted: 100,
    territory_captured: 60,
    battle_won: 50,
    battle_defended: 40,
    village_liberated: 75,
    event_completed: 30,
    population_healed: 20
  }

  @doc "Table des sources d'XP avec leurs récompenses de base."
  def xp_sources, do: @xp_sources

  # ── Traitement centralisé d'une action ───────────────────────────────────

  @doc """
  Traite une action du joueur : attribue l'XP, vérifie et complète les
  objectifs éligibles, met à jour le niveau et octroie des points de recherche.

  Retourne `{:ok, result}` où `result` contient :
  - `:user`             — utilisateur mis à jour
  - `:level_ups`        — liste des niveaux franchis
  - `:new_objectives`   — liste des IDs d'objectifs nouvellement complétés
  - `:xp_gained`        — XP total attribué (source + bonus objectifs)
  - `:rp_gained`        — RP octroyés par les passages de niveau
  """
  def process_progress(user_id, source, extra_xp \\ 0) when is_atom(source) do
    base_xp = Map.get(@xp_sources, source, 0) + extra_xp

    Repo.transaction(fn ->
      user = Repo.get!(User, user_id)
      castles = Repo.all(from c in Castle, where: c.owner_id == ^user_id)

      already_done = user.objectives_completed || []

      # Détection des objectifs nouvellement complétés
      newly_completed =
        @objectives
        |> Enum.filter(fn obj -> obj.id not in already_done end)
        |> Enum.filter(fn obj -> objective_met?(obj.id, user, castles) end)

      bonus_xp = Enum.sum(Enum.map(newly_completed, & &1.xp))
      total_xp_gained = base_xp + bonus_xp

      new_xp = (user.xp || 0) + total_xp_gained
      new_completed = already_done ++ Enum.map(newly_completed, & &1.id)

      # Calcul du nouveau niveau
      natural = level_from_xp(new_xp)
      new_level = min(effective_level(natural, new_completed), @max_level)
      old_level = user.level

      {level_ups, rp_gained} =
        if new_level > old_level do
          ups = Enum.to_list((old_level + 1)..new_level)
          rp = Enum.sum(Enum.map(old_level..(new_level - 1), &rp_for_level_up/1))
          {ups, rp}
        else
          {[], 0}
        end

      new_rp = (user.research_points || 0) + rp_gained

      {:ok, updated_user} =
        user
        |> User.changeset(%{
          xp: new_xp,
          level: new_level,
          research_points: new_rp,
          objectives_completed: new_completed
        })
        |> Repo.update()

      %{
        user: updated_user,
        level_ups: level_ups,
        new_objectives: Enum.map(newly_completed, & &1.id),
        xp_gained: total_xp_gained,
        rp_gained: rp_gained
      }
    end)
  end

  # ── Actions spécialisées ─────────────────────────────────────────────────

  @doc "Enregistre une victoire au combat et attribue l'XP correspondante."
  def report_battle_won(user_id) do
    Repo.transaction(fn ->
      user = Repo.get!(User, user_id)

      user
      |> User.changeset(%{battles_won: (user.battles_won || 0) + 1})
      |> Repo.update!()
    end)

    process_progress(user_id, :battle_won)
  end

  @doc "Enregistre une défense réussie et attribue l'XP correspondante."
  def report_battle_defended(user_id) do
    Repo.transaction(fn ->
      user = Repo.get!(User, user_id)

      user
      |> User.changeset(%{battles_defended: (user.battles_defended || 0) + 1})
      |> Repo.update!()
    end)

    process_progress(user_id, :battle_defended)
  end

  @doc "Enregistre une libération de village et attribue l'XP correspondante."
  def report_liberation(user_id) do
    Repo.transaction(fn ->
      user = Repo.get!(User, user_id)

      user
      |> User.changeset(%{liberations_done: (user.liberations_done || 0) + 1})
      |> Repo.update!()
    end)

    process_progress(user_id, :village_liberated)
  end

  # ── Résumé de progression ────────────────────────────────────────────────

  @doc """
  Retourne le résumé complet de progression d'un joueur :
  niveau, XP, objectifs avec leur progression détaillée.
  """
  def get_progression(user_id) do
    user = Repo.get(User, user_id)

    unless user do
      {:error, :user_not_found}
    else
      castles = Repo.all(from c in Castle, where: c.owner_id == ^user_id)

      xp = user.xp || 0
      level = user.level || 1
      completed = user.objectives_completed || []

      xp_start = total_xp_for_level(level)
      xp_end = if level < @max_level, do: total_xp_for_level(level + 1), else: xp_start

      # Enrichissement des objectifs avec leur avancement
      objectives_data =
        Enum.map(@objectives, fn obj ->
          obj
          |> Map.put(:completed, obj.id in completed)
          |> Map.put(:progress, objective_progress(obj.id, user, castles))
          # Sérialisation de l'atome :type en chaîne pour l'API
          |> Map.put(:type, Atom.to_string(obj.type))
        end)

      {:ok,
       %{
         level: level,
         xp: xp,
         xp_current_level: xp_start,
         xp_next_level: xp_end,
         xp_progress: xp - xp_start,
         xp_needed: xp_end - xp_start,
         objectives: objectives_data,
         battles_won: user.battles_won || 0,
         battles_defended: user.battles_defended || 0,
         liberations_done: user.liberations_done || 0
       }}
    end
  end

  # ── Conditions des objectifs ─────────────────────────────────────────────

  defp objective_met?("first_building", _user, castles) do
    # Au moins un bâtiment hors hôtel de ville
    Enum.any?(castles, fn c -> map_size(c.buildings || %{}) > 1 end)
  end

  defp objective_met?("pop_500", _user, castles) do
    Enum.any?(castles, fn c -> (c.population || 0) >= 500 end)
  end

  defp objective_met?("pop_1000", _user, castles) do
    Enum.any?(castles, fn c -> (c.population || 0) >= 1000 end)
  end

  defp objective_met?("expand_territory", _user, castles) do
    length(castles) >= 2
  end

  defp objective_met?("win_first_battle", user, _castles) do
    (user.battles_won || 0) >= 1
  end

  defp objective_met?("first_defense", user, _castles) do
    (user.battles_defended || 0) >= 1
  end

  defp objective_met?("first_liberation", user, _castles) do
    (user.liberations_done || 0) >= 1
  end

  defp objective_met?("play_7_days", user, _castles) do
    seconds_since = NaiveDateTime.diff(NaiveDateTime.utc_now(), user.inserted_at)
    seconds_since >= 7 * 24 * 3600
  end

  defp objective_met?("first_castle", _user, castles) do
    Enum.any?(castles, fn c -> c.is_castle end)
  end

  defp objective_met?("win_5_battles", user, _castles) do
    (user.battles_won || 0) >= 5
  end

  defp objective_met?("liberate_5_villages", user, _castles) do
    (user.liberations_done || 0) >= 5
  end

  defp objective_met?("control_5_villages", _user, castles) do
    length(castles) >= 5
  end

  defp objective_met?(_unknown, _user, _castles), do: false

  # ── Progression détaillée des objectifs ─────────────────────────────────

  defp objective_progress("play_7_days", user, _) do
    seconds_since = NaiveDateTime.diff(NaiveDateTime.utc_now(), user.inserted_at)
    days = div(seconds_since, 86_400)
    %{current: min(days, 7), required: 7, unit: "days"}
  end

  defp objective_progress("pop_500", _, castles) do
    max_pop = castles |> Enum.map(&(&1.population || 0)) |> Enum.max(fn -> 0 end)
    %{current: min(max_pop, 500), required: 500, unit: "population"}
  end

  defp objective_progress("pop_1000", _, castles) do
    max_pop = castles |> Enum.map(&(&1.population || 0)) |> Enum.max(fn -> 0 end)
    %{current: min(max_pop, 1000), required: 1000, unit: "population"}
  end

  defp objective_progress("expand_territory", _, castles) do
    %{current: min(length(castles), 2), required: 2, unit: "territories"}
  end

  defp objective_progress("control_5_villages", _, castles) do
    %{current: min(length(castles), 5), required: 5, unit: "territories"}
  end

  defp objective_progress("win_first_battle", user, _) do
    %{current: min(user.battles_won || 0, 1), required: 1, unit: "battles"}
  end

  defp objective_progress("win_5_battles", user, _) do
    %{current: min(user.battles_won || 0, 5), required: 5, unit: "battles"}
  end

  defp objective_progress("first_defense", user, _) do
    %{current: min(user.battles_defended || 0, 1), required: 1, unit: "battles"}
  end

  defp objective_progress("first_liberation", user, _) do
    %{current: min(user.liberations_done || 0, 1), required: 1, unit: "liberations"}
  end

  defp objective_progress("liberate_5_villages", user, _) do
    %{current: min(user.liberations_done || 0, 5), required: 5, unit: "liberations"}
  end

  defp objective_progress("first_building", _, castles) do
    count = castles |> Enum.map(fn c -> max(map_size(c.buildings || %{}) - 1, 0) end) |> Enum.max(fn -> 0 end)
    %{current: min(count, 1), required: 1, unit: "buildings"}
  end

  defp objective_progress("first_castle", _, castles) do
    count = Enum.count(castles, & &1.is_castle)
    %{current: min(count, 1), required: 1, unit: "castles"}
  end

  defp objective_progress(_, _, _), do: nil
end
