// Client API minimal pour le frontend PoC.
// Les fonctions retournent un objet { status, body }.
const API_BASE = (import.meta.env.VITE_API_URL as string) || "http://localhost:4000"

async function request(method: string, path: string, body?: any, token?: string) {
  const res = await fetch(API_BASE + path, {
    credentials: 'omit',
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const text = await res.text()
  try { return { status: res.status, body: text ? JSON.parse(text) : null } }
  catch { return { status: res.status, body: text } }
}

/**
 * Inscription d'un utilisateur (POST /auth/register)
 * @param username Nom d'utilisateur
 * @param password Mot de passe
 */
export async function register(username: string, password: string) {
  return request('POST', '/auth/register', { username, password })
}

/**
 * Connexion et récupération d'un token JWT (POST /auth/login)
 */
export async function login(username: string, password: string) {
  return request('POST', '/auth/login', { username, password })
}

/**
 * Crée un château pour l'utilisateur authentifié.
 */
export async function createCastle(token: string, name: string) {
  return request('POST', '/castles', { name }, token)
}

/**
 * Liste les châteaux de l'utilisateur courant.
 */
export async function listCastles(token: string) {
  return request('GET', '/castles', null, token)
}

/**
 * Liste les points de carte derives des map_tiles (capture potentielle).
 */
export async function listMapPoints(limit = 3000) {
  return request('GET', `/map/points?limit=${limit}`)
}

export { request }
export default { register, login, createCastle, listCastles, listMapPoints, request }
