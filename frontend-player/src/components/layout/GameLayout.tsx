import React, { Suspense, lazy, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Header } from './Header'
import { VillageView } from '../views/VillageView'
import { CastleView } from '../views/CastleView'
import { DiplomacyView } from '../views/DiplomacyView'
import { MessagingView } from '../views/MessagingView'
import { ResearchView } from '../views/ResearchView'
import { ProgressionView } from '../views/ProgressionView'
import type { ViewMode, LayerMode, Domain, PlayerInfo, ProgressionData } from '../../hooks/useGameState'

const MapView = lazy(() => import('../views/MapView').then((m) => ({ default: m.MapView })))

type GameLayoutProps = {
  token: string
  playerInfo: PlayerInfo | null
  domains: Domain[]
  villages: Domain[]
  castles: Domain[]
  selectedDomain: Domain | null
  selectedDomainId: number | null
  setSelectedDomainId: (id: number) => void
  view: ViewMode
  setView: (v: ViewMode) => void
  layer: LayerMode
  setLayer: (l: LayerMode) => void
  loading: boolean
  setLoading: (v: boolean) => void
  loadDomains: () => void
  loadPlayer: () => void
  progression: ProgressionData | null
  loadProgression: () => void
  onLogout: () => void
  countdown: number
  totalSeconds: number
  isRefreshing: boolean
  triggerRefresh: () => void
}

export function GameLayout({
  token,
  playerInfo,
  domains,
  villages,
  castles,
  selectedDomain,
  selectedDomainId,
  setSelectedDomainId,
  view,
  setView,
  layer,
  setLayer,
  loading,
  setLoading,
  loadDomains,
  loadPlayer,
  progression,
  loadProgression,
  onLogout,
  countdown,
  totalSeconds,
  isRefreshing,
  triggerRefresh,
}: GameLayoutProps) {
  const { t } = useTranslation()

  // Informations joueur affichées dans le header
  const totals = useMemo(() => ({
    gold: Number(playerInfo?.gold || 0),
    faith: Number(playerInfo?.faith || 0),
    influence: Number(playerInfo?.influence || 0),
    research_points: Number(playerInfo?.research_points || 0),
  }), [playerInfo])

  function handleTileSelect(tile: { x: number; y: number }) {
    const domainOnTile = domains.find((d) => d.tile_x === tile.x && d.tile_y === tile.y)
    if (domainOnTile) setSelectedDomainId(domainOnTile.id)
  }

  function renderMainView() {
    switch (view) {
      case 'map':
        return (
          <Suspense fallback={<div className="view-loading">{t('map.loading')}</div>}>
            <MapView
              token={token}
              playerInfo={playerInfo}
              onTileSelect={handleTileSelect}
              layer={layer}
              onLayerChange={setLayer}
            />
          </Suspense>
        )
      case 'villages':
        return (
          <VillageView
            token={token}
            villages={villages}
            selectedDomain={selectedDomain}
            selectedDomainId={selectedDomainId}
            setSelectedDomainId={setSelectedDomainId}
            loading={loading}
            setLoading={setLoading}
            loadDomains={loadDomains}
            loadPlayer={loadPlayer}
            playerInfo={playerInfo}
          />
        )
      case 'castles':
        return (
          <CastleView
            token={token}
            castles={castles}
            selectedDomain={selectedDomain}
            selectedDomainId={selectedDomainId}
            setSelectedDomainId={setSelectedDomainId}
            loading={loading}
            setLoading={setLoading}
            loadDomains={loadDomains}
            playerInfo={playerInfo}
          />
        )
      case 'diplomacy':
        return <DiplomacyView playerInfo={playerInfo} />
      case 'messaging':
        return <MessagingView token={token} />
      case 'research':
        return <ResearchView playerInfo={playerInfo} token={token} />
      case 'progression':
        return (
          <ProgressionView
            token={token}
            progression={progression}
            loadProgression={loadProgression}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className="game-layout">
      <Header
        playerInfo={playerInfo}
        domains={domains}
        selectedDomainId={selectedDomainId}
        onSelectDomain={setSelectedDomainId}
        view={view}
        onChangeView={setView}
        onLogout={onLogout}
        totals={totals}
        countdown={countdown}
        totalSeconds={totalSeconds}
        isRefreshing={isRefreshing}
        onRefresh={triggerRefresh}
      />

      <main className="game-body">
        {loading && <div className="loading-bar" />}
        {renderMainView()}
      </main>
    </div>
  )
}
