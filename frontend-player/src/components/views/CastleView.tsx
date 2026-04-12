import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import * as api from '../../api'
import type { Domain } from '../../hooks/useGameState'

type CastleViewProps = {
  token: string
  castles: Domain[]
  selectedDomain: Domain | null
  selectedDomainId: number | null
  setSelectedDomainId: (id: number) => void
  loading: boolean
  setLoading: (v: boolean) => void
  loadDomains: () => void
  playerInfo?: import('../../hooks/useGameState').PlayerInfo | null
}

// Structures défensives constructibles
const STRUCTURE_DEFS = [
  { key: 'wall', icon: '🧱', cost: { wood: 20, stone: 50 } },
  { key: 'tower', icon: '🗼', cost: { wood: 30, stone: 70 } },
  { key: 'gatehouse', icon: '🚪', cost: { wood: 40, stone: 60 } },
  { key: 'moat', icon: '🌊', cost: { wood: 10, stone: 30 } },
  { key: 'wolf_pit', icon: '🐺', cost: { wood: 15, stone: 20 } },
  { key: 'oil_pot', icon: '🔥', cost: { wood: 25, stone: 15 } },
  { key: 'keep', icon: '🏯', cost: { wood: 80, stone: 100 } },
  { key: 'chapel', icon: '⛪', cost: { wood: 30, stone: 40 } },
]

export function CastleView({
  token,
  castles,
  selectedDomain,
  selectedDomainId,
  setSelectedDomainId,
  loading,
  setLoading,
  loadDomains,
  playerInfo,
}: CastleViewProps) {
  const { t } = useTranslation()
  const [draggedStructure, setDraggedStructure] = useState<string | null>(null)
  const [recruitAmount, setRecruitAmount] = useState(5)

  const castle = selectedDomain?.is_castle ? selectedDomain : null

  async function handleRecruit() {
    if (!castle) return
    setLoading(true)
    await api.recruitUnits(token, castle.id, recruitAmount)
    loadDomains()
    setLoading(false)
  }

  function handleDragStart(structureKey: string) {
    setDraggedStructure(structureKey)
  }

  function handleDragEnd() {
    setDraggedStructure(null)
  }

  function handleDrop() {
    if (draggedStructure) {
      // Placeholder : logique de placement de fortification à implémenter
      setDraggedStructure(null)
    }
  }

  return (
    <div className="view-castle">
      {/* Panneau latéral gauche : liste des châteaux */}
      <aside className="castle-list-panel">
        <h3>{t('header.nav.castles')}</h3>
        {castles.length === 0 ? (
          <p className="empty-text">{t('common.no_data')}</p>
        ) : (
          <ul className="domain-list">
            {castles.map((c) => (
              <li
                key={c.id}
                className={`domain-item ${selectedDomainId === c.id ? 'selected' : ''}`}
                onClick={() => setSelectedDomainId(c.id)}
              >
                <span className="domain-name">🏰 {c.name}</span>
                <span className="domain-pop">{c.population ?? 0}</span>
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* Zone centrale : vue du château */}
      <div className="castle-main" onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
        {castle ? (
          <>
            <div className="castle-header">
              <h2>{castle.name}</h2>
              <div className="recruit-controls">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={recruitAmount}
                  onChange={(e) => setRecruitAmount(Math.max(1, Number(e.target.value)))}
                />
                <button className="btn-recruit" onClick={handleRecruit} disabled={loading}>
                  {t('castle.recruit')}
                </button>
              </div>
            </div>

            <div className="castle-stats">
              <div className="stat">
                <span>{t('village.stats.population')}</span>
                <strong>{castle.population ?? 0}</strong>
              </div>
              <div className="stat">
                <span>{t('village.stats.coordinates')}</span>
                <strong>({castle.tile_x ?? '?'}, {castle.tile_y ?? '?'})</strong>
              </div>
              <div className="stat">
                <span>{t('header.resources.gold')}</span>
                <strong>{playerInfo?.gold ?? 0}</strong>
              </div>
              <div className="stat">
                <span>{t('header.resources.wood')}</span>
                <strong>{castle.resources?.wood ?? 0}</strong>
              </div>
              <div className="stat">
                <span>{t('header.resources.stone')}</span>
                <strong>{castle.resources?.stone ?? 0}</strong>
              </div>
            </div>

            {/* Zone de construction du château (drop zone) */}
            <div className={`castle-build-zone ${draggedStructure ? 'drag-active' : ''}`}>
              <div className="build-grid">
                {Object.entries(castle.buildings || {}).map(([key, val]) => (
                  <div key={key} className="placed-structure">
                    <span>{STRUCTURE_DEFS.find((s) => s.key === key)?.icon ?? '🏗️'}</span>
                    <span>{t(`castle.structures.${key}`, { defaultValue: key })}</span>
                    <span className="building-level">Nv. {(val as { level?: number })?.level ?? 1}</span>
                  </div>
                ))}
              </div>
              {draggedStructure && (
                <div className="drop-hint">{t('castle.drag_hint')}</div>
              )}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <p>{t('castle.no_castle')}</p>
          </div>
        )}
      </div>

      {/* Panneau latéral droit : fortifications disponibles */}
      <aside className="structure-panel">
        <h3>{t('castle.build_panel')}</h3>
        <p className="hint-text">{t('castle.drag_hint')}</p>
        <ul className="building-list">
          {STRUCTURE_DEFS.map((s) => (
            <li
              key={s.key}
              className="building-item"
              draggable
              onDragStart={() => handleDragStart(s.key)}
              onDragEnd={handleDragEnd}
            >
              <span className="building-icon">{s.icon}</span>
              <div className="building-info">
                <span className="building-name">{t(`castle.structures.${s.key}`)}</span>
                <span className="building-cost">
                  🪵{s.cost.wood} 🪨{s.cost.stone}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
