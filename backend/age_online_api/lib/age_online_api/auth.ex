defmodule AgeOnlineApi.Auth do
  @moduledoc """
  Module d'authentification pour le PoC AgeOnline.

  Fonctions principales :
  - `register_user/2` : crée un utilisateur en base avec hash du mot de passe (Pbkdf2),
  - `authenticate_user/2` : vérifie les identifiants et renvoie un token JWT,
  - `verify_token/1` : vérifie et retourne les claims d'un token JWT.

  Les tokens utilisent HS256 et contiennent le `sub` égal à l'`id` utilisateur.
  """

  alias AgeOnlineApi.{Repo, User}
  alias AgeOnlineApi.VillageService

  @doc "Inscrit un utilisateur et crée un village initial. Retourne `{:ok, user}` ou `{:error, raison}`."
  def register_user(username, password) do
    case Repo.get_by(User, username: username) do
      nil ->
        Repo.transaction(fn ->
          hash = Pbkdf2.hash_pwd_salt(password)
          user_result =
            %User{}
            |> User.changeset(%{username: username, password_hash: hash})
            |> Repo.insert()

          case user_result do
            {:ok, user} ->
              # Auto-créer un village initial
              case VillageService.create_initial_village(user.id) do
                {:ok, _village} -> user
                {:error, reason} -> Repo.rollback(reason)
              end
            {:error, reason} ->
              Repo.rollback(reason)
          end
        end)
      _ ->
        {:error, "user_exists"}
    end
  end

  @doc "Authentifie un utilisateur et renvoie `{:ok, token}` si succès."
  def authenticate_user(username, password) do
    case Repo.get_by(User, username: username) do
      %User{} = user ->
        if Pbkdf2.verify_pass(password, user.password_hash) do
          generate_token(%{"sub" => to_string(user.id), "role" => user.role || "player"})
        else
          {:error, "invalid_credentials"}
        end
      _ ->
        {:error, "invalid_credentials"}
    end
  end

  # Génère un token JWT signé avec la clé secrète.
  defp generate_token(claims) do
    signer = signer()

    case Joken.generate_and_sign(%{}, claims, signer) do
      {:ok, token, _claims} -> {:ok, token}
      {:error, _reason} -> {:error, "token_generation_failed"}
    end
  end

  @doc "Vérifie un token JWT et retourne `{:ok, claims}` ou une erreur."
  def verify_token(token) do
    signer = signer()

    case Joken.verify_and_validate(%{}, token, signer) do
      {:ok, claims} -> {:ok, claims}
      error -> error
    end
  end

  defp signer do
    secret =
      Application.get_env(:age_online_api, __MODULE__, [])
      |> Keyword.get(:jwt_secret, "change_this_secret_for_dev")

    Joken.Signer.create("HS256", secret)
  end
end
