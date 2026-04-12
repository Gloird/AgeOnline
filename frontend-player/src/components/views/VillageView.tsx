import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import * as api from '../../api'
import type { Domain } from '../../hooks/useGameState'
import { VillageViewer } from '../../VillageViewer'
import {
  BUILDINGS,
  computeProduction,
  computeBuildTime,
  computeStorageCapacity,
  computePopulationCapacity,
  formatBuildTime,
  mapTerrainToVillage,
  parseBuildingsFromBackend,
  type BuildingKey,
  type PlacedBuilding,
  type VillageTerrain,
} from '../../villageData'

type VillageViewProps = {
  token: string
  villages: Domain[]
  selectedDomain: Domain | null
  selectedDomainId: number | null
  setSelectedDomainId: (id: number) => void
  loading: boolean
  setLoading: (v: boolean) => void
  loadDomains: () => void
  loadPlayer: () => void
  playerInfo?: import('../../hooks/useGameState').PlayerInfo | null
}

// Liste ordonnée des bâtiments pour la palette
const PALETTE_KEYS: BuildingKey[] = [
  'farm', 'lumbermill', 'quarry', 'house', 'church', 'market',
  'barracks', 'blacksmith', 'granary', 'fishing_hut', 'hunter_lodge', 'woodcutter',
]

const BUILDING_ICONS: Record<BuildingKey, string> = {
  townhall: '🏛️',
  farm: '🌾',
  lumbermill: '🪓',
  quarry: '⛏️',
  house: '🏠',
  church: '⛪',
  market: '🏪',
  barracks: '⚔️',
  blacksmith: '🔨',
  granary: '🏚️',
  fishing_hut: '🎣',
  hunter_lodge: '🏹',
  woodcutter: '🪓',
}

export function VillageView({
  token,
  villages,
  selectedDomain,
  selectedDomainId,
  setSelectedDomainId,
  loading,
  setLoading,
  loadDomains,
  loadPlayer,
  playerInfo,
}: VillageViewProps) {
  const { t } = useTranslation()
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingKey | null>(null)
  const [selectedPlacedId, setSelectedPlacedId] = useState<string | null>(null)
  // Identifiants des recherches débloquées (pour le calcul des capacités de stockage)
  const [researchedIds, setResearchedIds] = useState<Set<string>>(new Set())
  // Horloge interne mise à jour chaque seconde pour les chrono de construction
  const [now, setNow] = useState(() => Date.now())
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const prevNowRef = useRef(Date.now())

  // Chargement des recherches débloquées au montage
  useEffect(() => {
    api.getResearch(token).then((r) => {
      if (r.status === 200 && Array.isArray(r.body?.researched)) {
        setResearchedIds(new Set<string>(r.body.researched as string[]))
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // Démarrer/arrêter le minuteur selon les bâtiments en cours de construction
  useEffect(() => {
    const village = selectedDomain && !selectedDomain.is_castle ? selectedDomain : null
    const placed = parseBuildingsFromBackend(village?.buildings)
    const hasActive = placed.some((b) => b.constructingUntil && b.constructingUntil > Date.now())
    if (hasActive && !timerRef.current) {
      timerRef.current = setInterval(() => setNow(Date.now()), 1000)
    } else if (!hasActive && timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDomain])

  // Recharger le village quand une construction vient de se terminer
  useEffect(() => {
    const prev = prevNowRef.current
    prevNowRef.current = now
    const justFinished = placedBuildings.some(
      (b) => b.constructingUntil && b.constructingUntil > prev && b.constructingUntil <= now
    )
    if (justFinished) {
      loadDomains()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now])

  const village = selectedDomain && !selectedDomain.is_castle ? selectedDomain : null
  const terrain: VillageTerrain = mapTerrainToVillage(village?.terrain)
  const placedBuildings = parseBuildingsFromBackend(village?.buildings)
  // La production n'affiche que les bâtiments dont la construction est terminée
  const production = computeProduction(placedBuildings, now)
  // Capacité de stockage et de population selon les bâtiments + recherches
  const storageCapacity = computeStorageCapacity(placedBuildings, researchedIds, now)
  const populationCapacity = computePopulationCapacity(placedBuildings, now)

  // Placement d'un nouveau bâtiment : le backend calcule le temps et déduit les ressources
  const handlePlaceBuilding = useCallback(async (key: BuildingKey, col: number, row: number) => {
    if (!village) return
    setLoading(true)
    const r = await api.placeBuilding(token, village.id, key, col, row)
    if (r.status === 201) {
      loadDomains()
      setSelectedBuilding(null)
    }
    setLoading(false)
  }, [village, token, loadDomains, setLoading])

  // Suppression d'un bâtiment posé
  const handleRemoveBuilding = useCallback(async () => {
    if (!village || !selectedPlacedId) return
    const building = placedBuildings.find((b) => b.id === selectedPlacedId)
    if (!building || building.key === 'townhall') return
    setLoading(true)
    const r = await api.demolishBuilding(token, village.id, selectedPlacedId)
    if (r.status === 200) {
      loadDomains()
      setSelectedPlacedId(null)
    }
    setLoading(false)
  }, [village, selectedPlacedId, placedBuildings, token, loadDomains, setLoading])

  async function handlePromote(villageId: number) {
    setLoading(true)
    const r = await api.promoteVillage(token, villageId)
    if (r.status === 200) {
      loadPlayer()
      loadDomains()
    }
    setLoading(false)
  }

  const selectedPlaced = selectedPlacedId ? placedBuildings.find((b) => b.id === selectedPlacedId) : null
  // Nombre de bâtiments prêts (hors townhall) pour estimer le temps dans la palette
  const builtCount = placedBuildings.filter(
    (b) => b.key !== 'townhall' && (!b.constructingUntil || b.constructingUntil <= now)
  ).length

  return (
    <div className="view-village">
      {/* Panneau latéral gauche : liste des villages */}
      <aside className="village-list-panel">
        <h3>{t('header.nav.villages')}</h3>
        {villages.length === 0 ? (
          <p className="empty-text">{t('common.no_data')}</p>
        ) : (
          <ul className="domain-list">
            {villages.map((v) => (
              <li
                key={v.id}
                className={`domain-item ${selectedDomainId === v.id ? 'selected' : ''}`}
                onClick={() => setSelectedDomainId(v.id)}
              >
                <span className="domain-name">🏘️ {v.name}</span>
                <span className="domain-pop">{v.population ?? 0}</span>
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* Zone centrale : canevas PixiJS du village */}
      <div className="village-main">
        {village ? (
          <>
            {/* En-tête compact au-dessus du canevas */}
            <div className="village-header">
              <h2>{village.name}</h2>
              <div className="village-header-stats">
                <span
                  className={`village-stat-chip${(village.population ?? 0) >= populationCapacity && populationCapacity > 0 ? ' stat-full' : ''}`}
                  title={t('village.capacity_label')}
                >
                  👥 {village.population ?? 0}/{populationCapacity}
                </span>
                <span
                  className={`village-stat-chip${(village.resources?.wood ?? 0) >= storageCapacity.wood && storageCapacity.wood > 0 ? ' stat-full' : ''}`}
                  title={t('village.capacity_label')}
                >
                  🪵 {village.resources?.wood ?? 0}/{storageCapacity.wood}
                </span>
                <span
                  className={`village-stat-chip${(village.resources?.stone ?? 0) >= storageCapacity.stone && storageCapacity.stone > 0 ? ' stat-full' : ''}`}
                  title={t('village.capacity_label')}
                >
                  🪨 {village.resources?.stone ?? 0}/{storageCapacity.stone}
                </span>
                <span
                  className={`village-stat-chip${(playerInfo?.gold ?? 0) >= storageCapacity.gold && storageCapacity.gold > 0 ? ' stat-full' : ''}`}
                  title={t('village.capacity_label')}
                >
                  🪙 {playerInfo?.gold ?? 0}/{storageCapacity.gold}
                </span>
                <span
                  className={`village-stat-chip${(village.resources?.food ?? 0) >= storageCapacity.food && storageCapacity.food > 0 ? ' stat-full' : ''}`}
                  title={t('village.capacity_label')}
                >
                  🍞 {village.resources?.food ?? 0}/{storageCapacity.food}
                </span>
              </div>
              {Number(village.population || 0) >= 500 && (
                <button
                  className="btn-promote"
                  onClick={() => handlePromote(village.id)}
                  disabled={loading}
                >
                  {t('village.promote')}
                </button>
              )}
            </div>

            {/* Barre de production */}
            <div className="village-production-bar">
              <span className="production-label">{t('village.production')}:</span>
              {production.wood > 0 && <span className="prod-chip">🪵 +{production.wood}/h</span>}
              {production.stone > 0 && <span className="prod-chip">🪨 +{production.stone}/h</span>}
              {production.food > 0 && <span className="prod-chip">🍞 +{production.food}/h</span>}
              {production.gold > 0 && <span className="prod-chip">🪙 +{production.gold}/h</span>}
              {production.faith > 0 && <span className="prod-chip">🙏 +{production.faith}/h</span>}
            </div>

            {/* Canevas du village */}
            <div className="village-canvas-wrapper">
              <VillageViewer
                terrain={terrain}
                placedBuildings={placedBuildings}
                selectedBuildingKey={selectedBuilding}
                onPlaceBuilding={handlePlaceBuilding}
                onSelectPlacedBuilding={setSelectedPlacedId}
                now={now}
              />
            </div>

            {/* Info bâtiment sélectionné */}
            {selectedPlaced && (
              <div className="village-building-info">
                <span>{BUILDING_ICONS[selectedPlaced.key]} {t(`village.buildings.${selectedPlaced.key}`)}</span>
                <span className="building-level">Nv. {selectedPlaced.level}</span>
                {selectedPlaced.constructingUntil && selectedPlaced.constructingUntil > now ? (
                  <span className="construction-timer">
                    ⏳ {formatBuildTime(Math.ceil((selectedPlaced.constructingUntil - now) / 1000))}
                  </span>
                ) : (
                  selectedPlaced.key !== 'townhall' && (
                    <button className="btn-demolish" onClick={handleRemoveBuilding}>
                      {t('village.demolish')}
                    </button>
                  )
                )}
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <p>{t('village.no_village')}</p>
          </div>
        )}
      </div>

      {/* Panneau latéral droit : palette de bâtiments */}
      <aside className="building-panel">
        <h3>{t('village.buildings_panel')}</h3>
        <p className="hint-text">{t('village.select_hint')}</p>
        <ul className="building-list">
          {PALETTE_KEYS.map((key) => {
            const def = BUILDINGS[key]
            const constraintLabel = def.constraint === 'near_water'
              ? t('village.constraint_water')
              : def.constraint === 'near_forest'
                ? t('village.constraint_forest')
                : null
            return (
              <li
                key={key}
                className={`building-item ${selectedBuilding === key ? 'selected' : ''}`}
                onClick={() => setSelectedBuilding(selectedBuilding === key ? null : key)}
              >
                <span className="building-icon">{BUILDING_ICONS[key]}</span>
                <div className="building-info">
                  <span className="building-name">{t(`village.buildings.${key}`)}</span>
                  <span className="building-cost">
                    🪵{def.cost.wood} 🪨{def.cost.stone}
                  </span>
                  {def.buildTime > 0 && (
                    <span className="building-buildtime">
                      ⏳ {formatBuildTime(computeBuildTime(def.buildTime, builtCount))}
                    </span>
                  )}
                  {constraintLabel && (
                    <span className="building-constraint">{constraintLabel}</span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </aside>
    </div>
  )
}
