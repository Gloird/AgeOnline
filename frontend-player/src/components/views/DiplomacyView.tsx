import React from 'react'
import { useTranslation } from 'react-i18next'
import type { PlayerInfo } from '../../hooks/useGameState'

type DiplomacyViewProps = {
  playerInfo: PlayerInfo | null
}

export function DiplomacyView({ playerInfo }: DiplomacyViewProps) {
  const { t } = useTranslation()

  const rank = getRank(playerInfo?.level ?? 1)

  return (
    <div className="view-diplomacy">
      <aside className="diplomacy-sidebar">
        <h3>{t('diplomacy.title')}</h3>

        <div className="diplomacy-player-rank">
          <div className="stat">
            <span>{t('diplomacy.rank')}</span>
            <strong>{t(`diplomacy.ranks.${rank}`)}</strong>
          </div>
          <div className="stat">
            <span>{t('diplomacy.honor')}</span>
            <strong>{playerInfo?.influence ?? 0}</strong>
          </div>
          <div className="stat">
            <span>{t('header.player.level')}</span>
            <strong>{playerInfo?.level ?? 1}</strong>
          </div>
        </div>

        <div className="diplomacy-section">
          <h4>{t('diplomacy.houses')}</h4>
          <p className="empty-text">{t('diplomacy.no_house')}</p>
        </div>
      </aside>

      <div className="diplomacy-main">
        <div className="diplomacy-section">
          <h3>{t('diplomacy.alliances')}</h3>
          <p className="empty-text">{t('common.no_data')}</p>
        </div>

        <div className="diplomacy-section">
          <h3>{t('diplomacy.wars')}</h3>
          <p className="empty-text">{t('common.no_data')}</p>
        </div>
      </div>
    </div>
  )
}

function getRank(level: number): string {
  if (level >= 20) return 'prince'
  if (level >= 15) return 'duke'
  if (level >= 10) return 'count'
  if (level >= 5) return 'baron'
  if (level >= 2) return 'lord'
  return 'villager'
}
