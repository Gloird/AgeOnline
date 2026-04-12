import React, { useCallback } from 'react'
import './i18n'
import { AuthScreen } from './components/auth/AuthScreen'
import { GameLayout } from './components/layout/GameLayout'
import { useAuth, usePlayer, useDomains, useNavigation, useAutoRefresh, useProgression } from './hooks/useGameState'

export default function App() {
  const { token, handleAuth, logout } = useAuth()
  const { playerInfo, loadPlayer } = usePlayer(token)
  const {
    domains,
    villages,
    castles,
    selectedDomain,
    selectedDomainId,
    setSelectedDomainId,
    loading,
    setLoading,
    loadDomains,
  } = useDomains(token)
  const { view, setView, layer, setLayer } = useNavigation()
  const { progression, loadProgression } = useProgression(token)

  // Actualisation automatique toutes les 30 secondes
  const refreshAll = useCallback(async () => {
    await Promise.all([loadDomains(), loadPlayer(), loadProgression()])
  }, [loadDomains, loadPlayer, loadProgression])

  const { countdown, totalSeconds, isRefreshing, triggerRefresh } = useAutoRefresh(refreshAll)

  if (!token) {
    return <AuthScreen onAuth={handleAuth} />
  }

  return (
    <GameLayout
      token={token}
      playerInfo={playerInfo}
      domains={domains}
      villages={villages}
      castles={castles}
      selectedDomain={selectedDomain}
      selectedDomainId={selectedDomainId}
      setSelectedDomainId={setSelectedDomainId}
      view={view}
      setView={setView}
      layer={layer}
      setLayer={setLayer}
      loading={loading}
      setLoading={setLoading}
      loadDomains={loadDomains}
      loadPlayer={loadPlayer}
      progression={progression}
      loadProgression={loadProgression}
      onLogout={logout}
      countdown={countdown}
      totalSeconds={totalSeconds}
      isRefreshing={isRefreshing}
      triggerRefresh={triggerRefresh}
    />
  )
}
