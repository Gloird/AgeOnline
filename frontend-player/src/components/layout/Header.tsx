import React, { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { ViewMode, Domain, PlayerInfo } from '../../hooks/useGameState'

// Constantes pour le cercle SVG de countdown
const RADIUS = 16
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

type HeaderProps = {
  playerInfo: PlayerInfo | null
  domains: Domain[]
  selectedDomainId: number | null
  onSelectDomain: (id: number) => void
  view: ViewMode
  onChangeView: (view: ViewMode) => void
  onLogout: () => void
  totals: {
    gold: number
    faith: number
    influence: number
    research_points: number
  }
  countdown: number
  totalSeconds: number
  isRefreshing: boolean
  onRefresh: () => void
}

export function Header({
  playerInfo,
  domains,
  selectedDomainId,
  onSelectDomain,
  view,
  onChangeView,
  onLogout,
  totals,
  countdown,
  totalSeconds,
  isRefreshing,
  onRefresh,
}: HeaderProps) {
  const { t, i18n } = useTranslation()
  const [profileOpen, setProfileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)

  // Suivi des variations de valeurs pour les animations delta
  type DeltaKey = 'gold' | 'faith' | 'influence' | 'research_points'
  type DeltaMap = Record<DeltaKey, number | null>
  const prevTotalsRef = useRef<typeof totals | null>(null)
  const [deltas, setDeltas] = useState<DeltaMap>({ gold: null, faith: null, influence: null, research_points: null })
  const deltaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!prevTotalsRef.current) {
      prevTotalsRef.current = totals
      return
    }
    const prev = prevTotalsRef.current
    const newDeltas: DeltaMap = {
      gold: totals.gold !== prev.gold ? totals.gold - prev.gold : null,
      faith: totals.faith !== prev.faith ? totals.faith - prev.faith : null,
      influence: totals.influence !== prev.influence ? totals.influence - prev.influence : null,
      research_points: totals.research_points !== prev.research_points ? totals.research_points - prev.research_points : null,
    }
    if (Object.values(newDeltas).some((v) => v !== null)) {
      prevTotalsRef.current = totals
      setDeltas(newDeltas)
      if (deltaTimerRef.current) clearTimeout(deltaTimerRef.current)
      deltaTimerRef.current = setTimeout(() => {
        setDeltas({ gold: null, faith: null, influence: null, research_points: null })
      }, 2200)
    }
  }, [totals])

  // Fermer le menu profil au clic extérieur
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const navItems: { key: ViewMode; icon: string }[] = [
    { key: 'map', icon: '🗺️' },
    { key: 'villages', icon: '🏘️' },
    { key: 'castles', icon: '🏰' },
    { key: 'diplomacy', icon: '⚜️' },
    { key: 'research', icon: '🔬' },
    { key: 'messaging', icon: '✉️' },
    { key: 'progression', icon: '⭐' },
  ]

  // Calcul du décalage SVG pour le cercle de countdown
  const progress = countdown / totalSeconds
  const strokeOffset = CIRCUMFERENCE * (1 - progress)

  return (
    <>
      <header className="game-header">
        {/* Titre du jeu */}
        <div className="header-brand">
          <h1 className="header-title">{t('header.game_title')}</h1>
        </div>

        {/* Navigation principale */}
        <nav className="header-nav">
          {navItems.map((item) => (
            <button
              key={item.key}
              className={`nav-btn ${view === item.key ? 'active' : ''}`}
              onClick={() => onChangeView(item.key)}
              title={t(`header.nav.${item.key}`)}
              aria-label={t(`header.nav.${item.key}`)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{t(`header.nav.${item.key}`)}</span>
            </button>
          ))}
        </nav>

        {/* Sélecteur de village */}
        <div className="header-village-selector">
          <select
            value={selectedDomainId ?? ''}
            onChange={(e) => onSelectDomain(Number(e.target.value))}
            aria-label={t('header.village_selector')}
          >
            <option value="" disabled>{t('header.village_selector')}</option>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.is_castle ? '🏰' : '🏘️'} {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Informations joueur */}
        <div className="header-resources">
          {([
            { key: 'gold' as const, icon: '💰' },
            { key: 'faith' as const, icon: '✝️' },
            { key: 'influence' as const, icon: '⚜️' },
            { key: 'research_points' as const, icon: '🔬' },
          ] as const).map(({ key, icon }) => (
            <div key={key} className="resource-item" title={t(`header.resources.${key}`)}>
              <span className="resource-icon">{icon}</span>
              <span className="resource-value">{totals[key]}</span>
              {deltas[key] !== null && (
                <span className={`resource-delta ${deltas[key]! > 0 ? 'delta-up' : 'delta-down'}`}>
                  {deltas[key]! > 0 ? '+' : ''}{deltas[key]}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Niveau joueur + barre XP mini */}
        <div className="header-player-info" role="button" tabIndex={0} onClick={() => onChangeView('progression')} title={t('progression.title')}>
          <span className="player-level">
            {t('header.player.level')} {playerInfo?.level ?? 1}
          </span>
          {(() => {
            const xp = playerInfo?.xp ?? 0
            // Formule miroir : XP pour le niveau courant
            const lvl = playerInfo?.level ?? 1
            const xpNeeded = Math.round(100 * Math.pow(lvl, 1.8))
            // XP accumulé depuis le début du niveau courant
            const xpStart = Array.from({ length: lvl - 1 }, (_, i) => Math.round(100 * Math.pow(i + 1, 1.8))).reduce((a, b) => a + b, 0)
            const xpProgress = xp - xpStart
            const pct = lvl >= 100 ? 100 : Math.min(100, Math.round((xpProgress / xpNeeded) * 100))
            return (
              <div className="header-xp-bar" title={`${xpProgress} / ${xpNeeded} XP`} aria-label={t('progression.xp')}>
                <div className="header-xp-fill" style={{ width: `${pct}%` }} />
              </div>
            )
          })()}
          <span className="player-name">{playerInfo?.username ?? '...'}</span>
        </div>

        {/* Indicateur de rechargement automatique + Profil */}
        <div className="header-actions" ref={profileRef}>
          {/* Cercle SVG de countdown — remplace le bouton de langue */}
          <button
            className={`refresh-countdown-btn${isRefreshing ? ' refreshing' : ''}`}
            onClick={onRefresh}
            title={
              isRefreshing
                ? t('header.refresh.refreshing')
                : t('header.refresh.tooltip', { seconds: countdown })
            }
            aria-label={
              isRefreshing
                ? t('header.refresh.refreshing')
                : t('header.refresh.aria', { seconds: countdown })
            }
          >
            <svg
              width="34"
              height="34"
              viewBox="0 0 40 40"
              className="refresh-svg"
              aria-hidden="true"
            >
              {/* Piste de fond */}
              <circle
                cx="20" cy="20" r={RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="3"
              />
              {/* Arc de progression */}
              <circle
                cx="20" cy="20" r={RADIUS}
                fill="none"
                stroke={isRefreshing ? 'var(--mint)' : 'var(--gold)'}
                strokeWidth="3"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={isRefreshing ? 0 : strokeOffset}
                strokeLinecap="round"
                style={{
                  transform: 'rotate(-90deg)',
                  transformOrigin: '50% 50%',
                  transition: isRefreshing ? 'none' : 'stroke-dashoffset 1s linear',
                }}
              />
              {/* Secondes restantes au centre */}
              {isRefreshing ? (
                <text
                  x="20" y="25"
                  textAnchor="middle"
                  fill="var(--mint)"
                  fontSize="14"
                  fontWeight="700"
                >
                  ↻
                </text>
              ) : (
                <text
                  x="20" y="25"
                  textAnchor="middle"
                  fill="var(--gold)"
                  fontSize="11"
                  fontWeight="700"
                >
                  {countdown}
                </text>
              )}
            </svg>
          </button>

          <button
            className="profile-btn"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-label={t('header.profile.title')}
          >
            👤
          </button>

          {profileOpen && (
            <div className="profile-dropdown">
              <button
                onClick={() => {
                  setProfileOpen(false)
                  setSettingsOpen(true)
                }}
              >
                {t('header.profile.settings')}
              </button>
              <button onClick={() => { setProfileOpen(false); onLogout() }}>
                {t('header.profile.logout')}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Modal Paramètres */}
      {settingsOpen && (
        <div
          className="settings-overlay"
          onClick={() => setSettingsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t('settings.title')}
        >
          <div
            className="settings-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="settings-header">
              <span className="settings-title">{t('settings.title')}</span>
              <button
                className="settings-close"
                onClick={() => setSettingsOpen(false)}
                aria-label={t('common.close')}
              >
                ✕
              </button>
            </div>
            <div className="settings-body">
              <div className="settings-section">
                <span className="settings-label">{t('settings.language')}</span>
                <div className="lang-options">
                  <button
                    className={`lang-option${i18n.language.startsWith('fr') ? ' active' : ''}`}
                    onClick={() => i18n.changeLanguage('fr')}
                    aria-pressed={i18n.language.startsWith('fr')}
                  >
                    🇫🇷 Français
                  </button>
                  <button
                    className={`lang-option${i18n.language.startsWith('en') ? ' active' : ''}`}
                    onClick={() => i18n.changeLanguage('en')}
                    aria-pressed={i18n.language.startsWith('en')}
                  >
                    🇬🇧 English
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

