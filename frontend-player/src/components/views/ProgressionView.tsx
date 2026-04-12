import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { ProgressionData, Objective, ObjectiveProgress } from '../../hooks/useGameState'

type ProgressionViewProps = {
  token: string
  progression: ProgressionData | null
  loadProgression: () => void
}

// Formule miroir côté frontend : XP pour passer du niveau n au niveau n+1
function xpForLevel(n: number): number {
  return Math.round(100 * Math.pow(n, 1.8))
}

// Points de recherche gagnés au prochain passage de niveau
function rpForNextLevel(level: number): number {
  return 10 + level * 2
}

function ObjectiveCard({ obj }: { obj: Objective }) {
  const { t } = useTranslation()

  const icon = obj.completed ? '✅' : obj.type === 'milestone' ? '🔒' : '⏳'
  const labelKey = `progression.objectives.${obj.id}`

  function renderProgress(p: ObjectiveProgress) {
    if (!p) return null
    const unitKey = `progression.progress_units.${p.unit}`
    return (
      <div className="obj-progress-bar-wrap">
        <div className="obj-progress-bar">
          <div
            className="obj-progress-fill"
            style={{ width: `${Math.min(100, Math.round((p.current / p.required) * 100))}%` }}
          />
        </div>
        <span className="obj-progress-text">
          {t(unitKey, { current: p.current, required: p.required })}
        </span>
      </div>
    )
  }

  return (
    <div className={`obj-card ${obj.completed ? 'obj-done' : ''} ${obj.type === 'milestone' ? 'obj-milestone' : ''}`}>
      <div className="obj-header">
        <span className="obj-icon">{icon}</span>
        <div className="obj-info">
          <span className="obj-name">{t(labelKey)}</span>
          {obj.type === 'milestone' && obj.milestone_level && !obj.completed && (
            <span className="obj-milestone-badge">
              {t('progression.objectives.milestone_label', { level: obj.milestone_level })}
            </span>
          )}
        </div>
        <span className="obj-xp-reward">{!obj.completed && `+${obj.xp} XP`}</span>
      </div>
      {!obj.completed && renderProgress(obj.progress)}
    </div>
  )
}

export function ProgressionView({ token: _token, progression, loadProgression }: ProgressionViewProps) {
  const { t } = useTranslation()

  useEffect(() => {
    loadProgression()
  }, [loadProgression])

  if (!progression) {
    return (
      <div className="progression-view">
        <div className="view-header">
          <h2>{t('progression.title')}</h2>
        </div>
        <p className="loading-text">{t('common.loading')}</p>
      </div>
    )
  }

  const { level, xp_progress, xp_needed, objectives, battles_won, battles_defended, liberations_done } = progression
  const isMaxLevel = level >= 100
  const pct = xp_needed > 0 ? Math.min(100, Math.round((xp_progress / xp_needed) * 100)) : 100
  const rpNext = rpForNextLevel(level)
  const nextLevelXp = xpForLevel(level)

  const milestones = objectives.filter((o) => o.type === 'milestone')
  const progress = objectives.filter((o) => o.type === 'progress')

  // Prochain jalon bloquant (non complété)
  const blockingMilestone = milestones
    .filter((m) => !m.completed && m.milestone_level !== null && (m.milestone_level ?? 0) > level)
    .sort((a, b) => (a.milestone_level ?? 0) - (b.milestone_level ?? 0))[0] ?? null

  return (
    <div className="progression-view">
      <div className="view-header">
        <h2>{t('progression.title')}</h2>
      </div>

      <div className="progression-content">

        {/* Carte principale : niveau + XP */}
        <div className="level-card">
          <div className="level-badge-large">
            <span className="level-number">{level}</span>
            <span className="level-label">{t('progression.level')}</span>
          </div>

          <div className="level-xp-section">
            {isMaxLevel ? (
              <p className="max-level-message">{t('progression.max_level')}</p>
            ) : (
              <>
                <div className="xp-bar-wrap">
                  <div className="xp-bar">
                    <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="xp-bar-label">
                    {t('progression.xp_progress', { current: xp_progress, needed: xp_needed })}
                  </span>
                </div>
                <p className="xp-to-next">
                  {t('progression.xp_to_next', { xp: nextLevelXp - xp_progress, next: level + 1 })}
                </p>
                <p className="research-reward">
                  {t('progression.research_reward', { rp: rpNext })}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Statistiques de combat */}
        <div className="progression-stats">
          <div className="stat-item">
            <span className="stat-icon">⚔️</span>
            <span className="stat-value">{battles_won}</span>
            <span className="stat-label">{t('progression.stats.battles_won')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-icon">🛡️</span>
            <span className="stat-value">{battles_defended}</span>
            <span className="stat-label">{t('progression.stats.battles_defended')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-icon">🕊️</span>
            <span className="stat-value">{liberations_done}</span>
            <span className="stat-label">{t('progression.stats.liberations')}</span>
          </div>
        </div>

        {/* Prochain jalon bloquant */}
        {blockingMilestone && (
          <div className="blocking-milestone-alert">
            <span className="alert-icon">⚠️</span>
            <div>
              <strong>{t('progression.objectives.milestone_label', { level: blockingMilestone.milestone_level })}</strong>
              <p>{t(`progression.objectives.${blockingMilestone.id}`)}</p>
            </div>
          </div>
        )}

        {/* Jalons */}
        <section className="objectives-section">
          <h3 className="section-title">🔒 {t('progression.objectives.title')} — Jalons</h3>
          <div className="objectives-list">
            {milestones.map((obj) => (
              <ObjectiveCard key={obj.id} obj={obj} />
            ))}
          </div>
        </section>

        {/* Objectifs de progression */}
        <section className="objectives-section">
          <h3 className="section-title">⏳ {t('progression.objectives.title')} — Progression</h3>
          <div className="objectives-list">
            {progress.map((obj) => (
              <ObjectiveCard key={obj.id} obj={obj} />
            ))}
          </div>
        </section>

      </div>
    </div>
  )
}
