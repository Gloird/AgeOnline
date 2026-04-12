import { useState, useCallback, useEffect, useRef } from 'react'

// Types du joueur
export type PlayerInfo = {
  id: number
  username: string
  level: number
  xp: number
  influence: number
  faith: number
  gold: number
  role: string
  research_points: number
}

// Types des domaines
export type Domain = {
  id: number
  name: string
  owner_id?: number
  resources?: { wood?: number; stone?: number; food?: number }
  population?: number
  influence_pts?: number
  faith?: number
  is_castle?: boolean
  tile_x?: number
  tile_y?: number
  terrain?: string
  buildings?: Record<string, { key?: string; x?: number; y?: number; level?: number }>
}

// Hook d'authentification
export function useAuth() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('age_token'))

  const handleAuth = useCallback((t: string) => {
    localStorage.setItem('age_token', t)
    setToken(t)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('age_token')
    setToken(null)
  }, [])

  return { token, handleAuth, logout }
}

// Types de navigation
export type ViewMode = 'map' | 'villages' | 'castles' | 'diplomacy' | 'messaging' | 'research' | 'progression'
export type LayerMode = 'political' | 'economic' | 'military'

// Hook de navigation
export function useNavigation() {
  const [view, setView] = useState<ViewMode>('map')
  const [layer, setLayer] = useState<LayerMode>('political')

  return { view, setView, layer, setLayer }
}

// Hook pour les domaines du joueur
export function useDomains(token: string | null) {
  const [domains, setDomains] = useState<Domain[]>([])
  const [selectedDomainId, setSelectedDomainId] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)

  const loadDomains = useCallback(async () => {
    if (!token) return
    const { listCastles } = await import('../api')
    const r = await listCastles(token)
    if (r.status === 200) {
      setDomains(r.body || [])
    }
  }, [token])

  useEffect(() => {
    loadDomains()
  }, [loadDomains])

  useEffect(() => {
    if (!selectedDomainId && domains.length > 0) {
      setSelectedDomainId(domains[0].id)
    }
  }, [domains, selectedDomainId])

  const villages = domains.filter((d) => !d.is_castle)
  const castles = domains.filter((d) => d.is_castle)
  const selectedDomain = domains.find((d) => d.id === selectedDomainId) || null

  return {
    domains,
    villages,
    castles,
    selectedDomain,
    selectedDomainId,
    setSelectedDomainId,
    loading,
    setLoading,
    loadDomains,
  }
}

// Hook pour les infos joueur
export function usePlayer(token: string | null) {
  const [playerInfo, setPlayerInfo] = useState<PlayerInfo | null>(null)

  const loadPlayer = useCallback(async () => {
    if (!token) return
    const { getPlayer } = await import('../api')
    const r = await getPlayer(token)
    if (r.status === 200) setPlayerInfo(r.body)
  }, [token])

  useEffect(() => {
    loadPlayer()
  }, [loadPlayer])

  return { playerInfo, loadPlayer }
}

// Hook d'actualisation automatique périodique
export function useAutoRefresh(
  onRefresh: () => Promise<void> | void,
  interval: number = 30000
) {
  const totalSeconds = Math.floor(interval / 1000)
  const [countdown, setCountdown] = useState(totalSeconds)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const countdownRef = useRef(totalSeconds)

  // Référence stable vers onRefresh pour éviter les re-render
  const onRefreshRef = useRef(onRefresh)
  useEffect(() => { onRefreshRef.current = onRefresh }, [onRefresh])

  const doRefresh = useCallback(async () => {
    setIsRefreshing(true)
    try {
      await onRefreshRef.current()
    } finally {
      setIsRefreshing(false)
    }
  }, [])

  const triggerRefresh = useCallback(() => {
    countdownRef.current = totalSeconds
    setCountdown(totalSeconds)
    doRefresh()
  }, [doRefresh, totalSeconds])

  useEffect(() => {
    const tick = setInterval(() => {
      countdownRef.current -= 1
      if (countdownRef.current <= 0) {
        countdownRef.current = totalSeconds
        doRefresh()
      }
      setCountdown(countdownRef.current)
    }, 1000)
    return () => clearInterval(tick)
  }, [doRefresh, totalSeconds])

  return { countdown, totalSeconds, isRefreshing, triggerRefresh }
}

// Types de progression
export type ObjectiveProgress = {
  current: number
  required: number
  unit: string
} | null

export type Objective = {
  id: string
  xp: number
  type: 'progress' | 'milestone'
  milestone_level: number | null
  description_key: string
  completed: boolean
  progress: ObjectiveProgress
}

export type ProgressionData = {
  level: number
  xp: number
  xp_current_level: number
  xp_next_level: number
  xp_progress: number
  xp_needed: number
  objectives: Objective[]
  battles_won: number
  battles_defended: number
  liberations_done: number
}

// Hook pour les données de progression du joueur
export function useProgression(token: string | null) {
  const [progression, setProgression] = useState<ProgressionData | null>(null)

  const loadProgression = useCallback(async () => {
    if (!token) return
    const { getProgression } = await import('../api')
    const r = await getProgression(token)
    if (r.status === 200) setProgression(r.body)
  }, [token])

  useEffect(() => {
    loadProgression()
  }, [loadProgression])

  return { progression, loadProgression }
}
