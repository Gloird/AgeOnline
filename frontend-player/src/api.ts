// Client API pour le frontend joueur.
// Toutes les requêtes passent par ce module centralisé.
const API_BASE = (import.meta.env.VITE_API_URL as string) || 'http://localhost:4000'

export async function request(method: string, path: string, body?: unknown, token?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(API_BASE + path, {
    credentials: 'omit',
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  })

  const text = await res.text()
  try {
    return { status: res.status, body: text ? JSON.parse(text) : null }
  } catch {
    return { status: res.status, body: text }
  }
}

// --- Authentification ---

export function register(username: string, password: string) {
  return request('POST', '/auth/register', { username, password })
}

export function login(username: string, password: string) {
  return request('POST', '/auth/login', { username, password })
}

// --- Endpoints joueur (préfixe /api/player) ---

export function getPlayer(token: string) {
  return request('GET', '/api/player/me', null, token)
}

export function listCastles(token: string) {
  return request('GET', '/api/player/castles', null, token)
}

export function createCastle(token: string, name: string) {
  return request('POST', '/api/player/castles', { name }, token)
}

export function recruitUnits(token: string, castleId: number, amount: number) {
  return request('POST', `/api/player/castles/${castleId}/recruit`, { amount }, token)
}

export function promoteVillage(token: string, villageId: number) {
  return request('PUT', `/api/player/villages/${villageId}/promote`, null, token)
}

export function captureTerritory(token: string, villageId: number, targetX: number, targetY: number) {
  return request('POST', `/api/player/villages/${villageId}/capture`, { target_x: targetX, target_y: targetY }, token)
}

export function placeBuilding(token: string, villageId: number, key: string, x: number, y: number) {
  return request('POST', `/api/player/villages/${villageId}/buildings`, { key, x, y }, token)
}

export function demolishBuilding(token: string, villageId: number, buildingId: string) {
  return request('DELETE', `/api/player/villages/${villageId}/buildings/${buildingId}`, null, token)
}

// --- Recherche ---

export function getResearch(token: string) {
  return request('GET', '/api/player/research', null, token)
}

export function unlockResearchNode(token: string, nodeId: string) {
  return request('POST', `/api/player/research/${nodeId}`, null, token)
}

// --- Progression et niveaux ---

export function getProgression(token: string) {
  return request('GET', '/api/player/progression', null, token)
}

export function reportBattleWon(token: string) {
  return request('POST', '/api/player/progression/battle/won', null, token)
}

export function reportBattleDefended(token: string) {
  return request('POST', '/api/player/progression/battle/defended', null, token)
}

export function reportLiberation(token: string) {
  return request('POST', '/api/player/progression/liberation', null, token)
}

// --- Carte (endpoints publics) ---

export function listMapPoints(limit = 3000) {
  return request('GET', `/map/points?limit=${limit}`)
}

export function listMapTiles(xMin = 0, xMax = 100, yMin = 0, yMax = 100) {
  return request('GET', `/map/tiles?x_min=${xMin}&x_max=${xMax}&y_min=${yMin}&y_max=${yMax}`)
}
