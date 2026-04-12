---
name: elixir-route
description: "Implémenter une route backend complète dans AgeOnline. Utiliser pour: ajouter un endpoint, nouvelle route API, nouvel endpoint joueur ou admin, exposer une fonctionnalité backend. Produit: déclaration de route dans le bon router, fonction de service métier avec ownership check, réponse JSON stable, test nominal + erreur."
argument-hint: "Description de la route (ex: 'GET /villages/:id/stats — retourner les statistiques d'un village')"
---

# Skill : Implémenter une route Elixir — AgeOnline

## Ce que ce skill produit

1. La route déclarée dans le bon router (player / admin / public)
2. La fonction de service métier avec ownership check et logique métier
3. La réponse JSON conforme au contrat API du projet
4. Un test minimal couvrant le cas nominal et un cas d'erreur

---

## Étape 1 — Choisir le bon router

| Type de route | Fichier | Accès |
|---------------|---------|-------|
| Authentification publique | `lib/age_online_api/router.ex` | Aucun JWT requis |
| Carte / points publics | `lib/age_online_api/router.ex` | Aucun JWT requis |
| Action joueur | `lib/age_online_api/routers/player_router.ex` | JWT requis (`AuthPlug`) |
| Action admin | `lib/age_online_api/routers/admin_router.ex` | JWT + rôle `admin` requis |

Les deux routers spécialisés sont branchés dans `router.ex` via :
```elixir
forward "/api/player", to: AgeOnlineApi.Routers.PlayerRouter
forward "/api/admin",  to: AgeOnlineApi.Routers.AdminRouter
```

---

## Étape 2 — Déclarer la route

### Template route joueur standard

```elixir
get "/ressource/:id" do
  user_id = conn.assigns[:current_user_id]

  with {:ok, resource_id} <- parse_positive_int(id) do
    case AgeOnlineApi.MonService.ma_fonction(resource_id, user_id) do
      {:ok, data} ->
        send_resp(conn, 200, Jason.encode!(data))
      {:error, "not_found"} ->
        send_resp(conn, 404, Jason.encode!(%{error: "not_found"}))
      {:error, reason} ->
        send_resp(conn, 400, Jason.encode!(%{error: reason}))
    end
  else
    _ ->
      send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
  end
end
```

### Template route POST avec body JSON

```elixir
post "/ressource" do
  user_id = conn.assigns[:current_user_id]

  with {:ok, champ1} <- required_string(conn.body_params, "champ1"),
       {:ok, champ2} <- required_int(conn.body_params, "champ2") do
    case AgeOnlineApi.MonService.creer(user_id, champ1, champ2) do
      {:ok, result} ->
        send_resp(conn, 201, Jason.encode!(result))
      {:error, reason} ->
        send_resp(conn, 400, Jason.encode!(%{error: reason}))
    end
  else
    _ ->
      send_resp(conn, 400, Jason.encode!(%{error: "invalid_request"}))
  end
end
```

### Codes HTTP à utiliser

| Situation | Code |
|-----------|------|
| Lecture réussie | 200 |
| Création réussie | 201 |
| Job asynchrone enqueued | 202 |
| Paramètre manquant ou invalide | 400 |
| JWT absent ou invalide | 401 (géré par `AuthPlug`) |
| Rôle insuffisant | 403 (géré par `AdminAuthPlug`) |
| Ressource introuvable | 404 |

---

## Étape 3 — Écrire la fonction de service

Le service se place dans `lib/age_online_api/<nom>_service.ex` ou dans un module existant si la logique est proche.

### Pattern complet (ownership + logique + Repo)

```elixir
def ma_fonction(resource_id, user_id) do
  resource = Repo.get(AgeOnlineApi.MonSchema, resource_id)

  cond do
    !resource ->
      {:error, "not_found"}

    resource.owner_id != user_id ->        # ← Ownership check OBLIGATOIRE
      {:error, "unauthorized"}

    # Condition métier spécifique
    !condition_metier?(resource) ->
      {:error, "code_erreur_stable"}

    true ->
      # Logique principale
      result = ...
      {:ok, result}
  end
end
```

### Pattern ownership via pattern matching (alternative concise)

```elixir
case Repo.get(AgeOnlineApi.MonSchema, resource_id) do
  %MonSchema{owner_id: ^user_id} = resource ->
    # owner vérifié par pattern match
    {:ok, traiter(resource)}

  %MonSchema{} ->
    {:error, "forbidden"}      # existe mais pas au bon owner

  nil ->
    {:error, "not_found"}
end
```

### Règles service

- **Toujours** vérifier l'ownership avant la logique métier
- Retourner `{:ok, data}` ou `{:error, "code_snake_case"}` — jamais de raise
- Les codes d'erreur sont en **snake_case**, stables, machine-readable
- Les opérations multi-étapes utilisent `Repo.transaction/1`
- Si un job asynchrone est nécessaire, utiliser Oban (ne pas bloquer la route)

---

## Étape 4 — Codes d'erreur standards

Réutiliser ces codes existants plutôt qu'en inventer de nouveaux :

| Code | Signification |
|------|---------------|
| `"invalid_request"` | Paramètre manquant ou format invalide |
| `"unauthorized"` | JWT invalide ou ressource n'appartient pas à l'utilisateur |
| `"forbidden"` | Authentifié mais rôle insuffisant |
| `"not_found"` | Ressource introuvable |
| `"insufficient_resources"` | Ressources insuffisantes (bois, pierre…) |
| `"village_not_found"` | Village introuvable |
| `"castle_not_found"` | Château introuvable |
| `"placement_conflict"` | Conflit de positionnement |
| `"update_failed"` | Erreur DB lors de la mise à jour |

---

## Étape 5 — Format des réponses JSON

**Ne jamais** envelopper dans `{status: ..., body: ...}` côté backend.
Le frontend `src/api.ts` ajoute cette enveloppe lui-même.

```elixir
# ✅ Correct
send_resp(conn, 200, Jason.encode!(%{id: 1, name: "Test"}))
send_resp(conn, 400, Jason.encode!(%{error: "not_found"}))

# ❌ Incorrect
send_resp(conn, 200, Jason.encode!(%{status: "ok", body: %{id: 1}}))
```

**Réponse pour une ressource unique :**
```elixir
%{id: resource.id, champ1: resource.champ1, champ2: resource.champ2}
```

**Réponse pour une liste paginée :**
```elixir
%{items: list, total: total, page: page, per_page: per_page}
```

**Réponse pour un job async :**
```elixir
%{status: "queued", resource_id: id, ready_in_seconds: delay}
```

---

## Étape 6 — Écrire le test minimal

Le test s'ajoute dans `test/api_e2e_test.exs` en suivant les patterns existants.

```elixir
setup do
  :ok = Ecto.Adapters.SQL.Sandbox.checkout(AgeOnlineApi.Repo)
  Ecto.Adapters.SQL.Sandbox.mode(AgeOnlineApi.Repo, {:shared, self()})
  :ok
end

test "GET /api/player/ma-route — cas nominal" do
  # 1. Créer les données nécessaires
  {:ok, user} = AgeOnlineApi.Auth.register_user("test_#{System.unique_integer()}", "password")
  {:ok, login} = AgeOnlineApi.Auth.login_user(user.username, "password")
  token = login.token

  # 2. Préparer les données liées
  # ...

  # 3. Appeler la route
  conn = request(:get, "/api/player/ma-route/#{id}", nil, [
    {"authorization", "Bearer #{token}"}
  ])

  # 4. Vérifier la réponse
  assert conn.status == 200
  body = decode_json(conn.resp_body)
  assert body["champ"] == valeur_attendue
end

test "GET /api/player/ma-route — non trouvé" do
  # ... setup utilisateur avec token ...
  conn = request(:get, "/api/player/ma-route/99999", nil, [
    {"authorization", "Bearer #{token}"}
  ])
  assert conn.status == 404
  assert decode_json(conn.resp_body)["error"] == "not_found"
end

test "GET /api/player/ma-route — sans token" do
  conn = request(:get, "/api/player/ma-route/1", nil, [])
  assert conn.status == 401
end
```

---

## Étape 7 — Checklist finale

- [ ] Route déclarée dans le bon router (player / admin / public)
- [ ] `user_id` extrait via `conn.assigns[:current_user_id]`
- [ ] Ownership vérifié **avant** toute logique métier
- [ ] Codes d'erreur stables en snake_case
- [ ] Réponse JSON sans enveloppe `{status, body}`
- [ ] Opérations multi-étapes dans `Repo.transaction/1`
- [ ] Jobs longs via Oban, pas inline dans la route
- [ ] Test nominal + test 404 + test 401 sans token
- [ ] Aucun secret ou stacktrace dans les réponses d'erreur
