import React from 'react'
import { useTranslation } from 'react-i18next'
import { MapViewer } from '../../MapViewer'
import type { LayerMode } from '../../hooks/useGameState'

type MapViewProps = {
  token: string
  playerInfo: unknown
  onTileSelect: (tile: { x: number; y: number }) => void
  layer: LayerMode
  onLayerChange: (l: LayerMode) => void
}

export function MapView({ token, playerInfo, onTileSelect, layer, onLayerChange }: MapViewProps) {
  const { t } = useTranslation()

  const layers: LayerMode[] = ['political', 'economic', 'military']

  return (
    <div className="view-map">
      {/* Barre de couches en overlay */}
      <div className="map-layer-bar">
        {layers.map((l) => (
          <button
            key={l}
            className={`layer-btn ${layer === l ? 'active' : ''}`}
            onClick={() => onLayerChange(l)}
          >
            {t(`map.layers.${l}`)}
          </button>
        ))}
      </div>

      {/* Carte PixiJS plein écran */}
      <div className="map-canvas-container">
        <MapViewer
          token={token}
          playerInfo={playerInfo}
          onTileSelect={onTileSelect}
          layer={layer}
        />
      </div>
    </div>
  )
}
