// Client API pour le frontend admin.
// Toutes les requêtes admin passent par /api/admin/*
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
export function login(username: string, password: string) {
  return request('POST', '/auth/login', { username, password })
}

// --- Admin: Statistiques ---
export function getStats(token: string) {
  return request('GET', '/api/admin/stats', null, token)
}

// --- Admin: Utilisateurs ---
export function listUsers(token: string, page = 1, perPage = 50) {
  return request('GET', `/api/admin/users?page=${page}&per_page=${perPage}`, null, token)
}

export function updateUser(token: string, userId: number, attrs: Record<string, unknown>) {
  return request('PUT', `/api/admin/users/${userId}`, attrs, token)
}

// --- Admin: Carte ---
export function listMapTiles(token: string, xMin = 0, xMax = 100, yMin = 0, yMax = 100) {
  return request('GET', `/api/admin/map/tiles?x_min=${xMin}&x_max=${xMax}&y_min=${yMin}&y_max=${yMax}`, null, token)
}

export function updateMapTile(token: string, tileId: number, attrs: Record<string, unknown>) {
  return request('PUT', `/api/admin/map/tiles/${tileId}`, attrs, token)
}

export function listMapPoints(token: string, limit = 5000) {
  return request('GET', `/api/admin/map/points?limit=${limit}`, null, token)
}

// --- Admin: Domaines (villages/châteaux) ---
export function listCastles(token: string, page = 1, perPage = 50) {
  return request('GET', `/api/admin/castles?page=${page}&per_page=${perPage}`, null, token)
}

export function createCastle(token: string, attrs: Record<string, unknown>) {
  return request('POST', '/api/admin/castles', attrs, token)
}

export function updateCastle(token: string, castleId: number, attrs: Record<string, unknown>) {
  return request('PUT', `/api/admin/castles/${castleId}`, attrs, token)
}

export function deleteCastle(token: string, castleId: number) {
  return request('DELETE', `/api/admin/castles/${castleId}`, null, token)
}

// --- Admin: Workers Oban ---
export function getWorkerStats(token: string) {
  return request('GET', '/api/admin/workers/stats', null, token)
}

export function listWorkerJobs(token: string, page = 1, perPage = 50, filters?: { state?: string; queue?: string; worker?: string }) {
  const params = new URLSearchParams({ page: String(page), per_page: String(perPage) })
  if (filters?.state) params.set('state', filters.state)
  if (filters?.queue) params.set('queue', filters.queue)
  if (filters?.worker) params.set('worker', filters.worker)
  return request('GET', `/api/admin/workers/jobs?${params}`, null, token)
}

export function getWorkerJob(token: string, jobId: number) {
  return request('GET', `/api/admin/workers/jobs/${jobId}`, null, token)
}

export function cancelWorkerJob(token: string, jobId: number) {
  return request('POST', `/api/admin/workers/jobs/${jobId}/cancel`, null, token)
}

export function retryWorkerJob(token: string, jobId: number) {
  return request('POST', `/api/admin/workers/jobs/${jobId}/retry`, null, token)
}

export function purgeWorkerJobs(token: string, state: string) {
  return request('POST', '/api/admin/workers/purge', { state }, token)
}

export function pauseQueue(token: string, queueName: string) {
  return request('POST', `/api/admin/workers/queues/${queueName}/pause`, null, token)
}

export function resumeQueue(token: string, queueName: string) {
  return request('POST', `/api/admin/workers/queues/${queueName}/resume`, null, token)
}
