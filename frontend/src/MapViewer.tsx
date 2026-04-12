import React, { useEffect, useRef, useState } from 'react'
import * as PIXI from 'pixi.js'
import * as api from './api'
import {
  WORLD_FORESTS,
  WORLD_HIGHLANDS,
  WORLD_ISLANDS,
  WORLD_LABELS,
  WORLD_OUTLINE,
  WORLD_RIVERS,
} from './gameMapData'

type TileCoord = { x: number; y: number }

type MapViewerProps = {
  token: string
  playerInfo: any
  onTileSelect?: (tile: TileCoord) => void
  layer?: 'political' | 'economic' | 'military'
}

type MapPoint = {
  id: string
  name: string
  type: 'village' | 'castle'
  terrain: 'plain' | 'forest' | 'river' | 'highland'
  archetype: string
  tile_x: number
  tile_y: number
  importance: 1 | 2 | 3
}

type SeasonMode = 'spring' | 'summer' | 'autumn' | 'winter'
type TerrainTexType = 'plain' | 'forest' | 'highland' | 'river' | 'sea'
type AtlasBiome = 'grass' | 'beach' | 'dryForest' | 'mountain' | 'snow' | 'swamp' | 'ocean' | 'riverWater'

const MAP_SCALE = 3
const WORLD_WIDTH = 1120 * MAP_SCALE
const WORLD_HEIGHT = 980 * MAP_SCALE
const VIEW_PADDING = 56
const GRID_MIN_X = 95 * MAP_SCALE
const GRID_MAX_X = 1025 * MAP_SCALE
const GRID_MIN_Y = 120 * MAP_SCALE
const GRID_MAX_Y = 970 * MAP_SCALE

export function MapViewer({ playerInfo, onTileSelect, layer = 'political' }: MapViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<PIXI.Application | null>(null)
  const worldRef = useRef<PIXI.Container | null>(null)
  const mapBaseRef = useRef<PIXI.Graphics | null>(null)
  const landMaskRef = useRef<PIXI.Graphics | null>(null)
  const textureLayerRef = useRef<PIXI.Container | null>(null)
  const terrainRef = useRef<PIXI.Container | null>(null)
  const riversRef = useRef<PIXI.Container | null>(null)
  const decorRef = useRef<PIXI.Container | null>(null)
  const cartographyRef = useRef<PIXI.Container | null>(null)
  const zonesRef = useRef<PIXI.Container | null>(null)
  const labelsRef = useRef<PIXI.Container | null>(null)
  const feedbackRef = useRef<PIXI.Container | null>(null)
  const cloudDriftRef = useRef<Array<{ sprite: PIXI.Graphics; speed: number; baseY: number; amplitude: number; phase: number }>>([])
  const atmosphereTickerRef = useRef<((delta: number) => void) | null>(null)
  const dragRef = useRef({ dragging: false, lastX: 0, lastY: 0 })
  const panRef = useRef({ x: 0, y: 0 })
  const viewportRef = useRef({ width: 1180, height: 760 })
  const baseScaleRef = useRef(1)
  const zoomRef = useRef(1)
  const layerRef = useRef(layer)
  const seasonRef = useRef<SeasonMode>('summer')
  const onTileSelectRef = useRef(onTileSelect)
  const pointsRef = useRef<MapPoint[]>([])
  const texturesRef = useRef<Record<string, PIXI.Texture>>({})
  const atlasSheetPathRef = useRef<string | null>(null)
  const texturePathRef = useRef({
    plain: '/textures/medieval/plain.svg',
    forest: '/textures/medieval/forest.svg',
    highland: '/textures/medieval/highland.svg',
    river: '/textures/medieval/river.svg',
    sea: '/textures/medieval/sea.svg',
  })

  const atlasBiomeFrames: Record<AtlasBiome, PIXI.Rectangle[]> = {
    grass: [
      new PIXI.Rectangle(296, 14, 72, 72),
      new PIXI.Rectangle(378, 14, 72, 72),
      new PIXI.Rectangle(460, 14, 72, 72),
      new PIXI.Rectangle(296, 96, 72, 72),
      new PIXI.Rectangle(378, 96, 72, 72),
      new PIXI.Rectangle(460, 96, 72, 72),
    ],
    beach: [
      new PIXI.Rectangle(14, 664, 72, 72),
      new PIXI.Rectangle(96, 664, 72, 72),
      new PIXI.Rectangle(178, 664, 72, 72),
      new PIXI.Rectangle(14, 746, 72, 72),
      new PIXI.Rectangle(96, 746, 72, 72),
      new PIXI.Rectangle(178, 746, 72, 72),
    ],
    dryForest: [
      new PIXI.Rectangle(14, 292, 72, 72),
      new PIXI.Rectangle(96, 292, 72, 72),
      new PIXI.Rectangle(178, 292, 72, 72),
      new PIXI.Rectangle(296, 388, 72, 72),
      new PIXI.Rectangle(378, 388, 72, 72),
      new PIXI.Rectangle(460, 388, 72, 72),
    ],
    mountain: [
      new PIXI.Rectangle(296, 666, 72, 72),
      new PIXI.Rectangle(378, 666, 72, 72),
      new PIXI.Rectangle(460, 666, 72, 72),
      new PIXI.Rectangle(568, 944, 72, 72),
      new PIXI.Rectangle(650, 944, 72, 72),
    ],
    snow: [
      new PIXI.Rectangle(14, 852, 72, 72),
      new PIXI.Rectangle(96, 852, 72, 72),
      new PIXI.Rectangle(178, 852, 72, 72),
      new PIXI.Rectangle(14, 934, 72, 72),
      new PIXI.Rectangle(96, 934, 72, 72),
      new PIXI.Rectangle(178, 934, 72, 72),
    ],
    swamp: [
      new PIXI.Rectangle(568, 1038, 72, 72),
      new PIXI.Rectangle(650, 1038, 72, 72),
      new PIXI.Rectangle(568, 1120, 72, 72),
      new PIXI.Rectangle(650, 1120, 72, 72),
      new PIXI.Rectangle(568, 1202, 72, 72),
      new PIXI.Rectangle(650, 1202, 72, 72),
    ],
    ocean: [
      new PIXI.Rectangle(14, 664, 72, 72),
      new PIXI.Rectangle(96, 664, 72, 72),
      new PIXI.Rectangle(14, 746, 72, 72),
      new PIXI.Rectangle(96, 746, 72, 72),
      new PIXI.Rectangle(14, 1316, 72, 72),
    ],
    riverWater: [
      new PIXI.Rectangle(378, 482, 72, 72),
      new PIXI.Rectangle(460, 482, 72, 72),
      new PIXI.Rectangle(378, 564, 72, 72),
      new PIXI.Rectangle(460, 564, 72, 72),
      new PIXI.Rectangle(14, 1200, 72, 72),
    ],
  }

  const atlasPoiFrames: PIXI.Rectangle[] = [
    new PIXI.Rectangle(300, 1228, 44, 44),
    new PIXI.Rectangle(354, 1228, 44, 44),
    new PIXI.Rectangle(408, 1228, 44, 44),
    new PIXI.Rectangle(462, 1228, 44, 44),
    new PIXI.Rectangle(516, 1228, 44, 44),
    new PIXI.Rectangle(570, 1228, 44, 44),
  ]

  const atlasFrames: Record<TerrainTexType, PIXI.Rectangle[]> = {
    plain: [
      new PIXI.Rectangle(296, 14, 72, 72),
      new PIXI.Rectangle(378, 14, 72, 72),
      new PIXI.Rectangle(460, 14, 72, 72),
      new PIXI.Rectangle(460, 178, 72, 72),
    ],
    forest: [
      new PIXI.Rectangle(296, 388, 72, 72),
      new PIXI.Rectangle(378, 388, 72, 72),
      new PIXI.Rectangle(460, 388, 72, 72),
      new PIXI.Rectangle(378, 470, 72, 72),
    ],
    highland: [
      new PIXI.Rectangle(296, 666, 72, 72),
      new PIXI.Rectangle(378, 666, 72, 72),
      new PIXI.Rectangle(460, 666, 72, 72),
      new PIXI.Rectangle(568, 944, 72, 72),
    ],
    river: [
      new PIXI.Rectangle(378, 482, 72, 72),
      new PIXI.Rectangle(460, 482, 72, 72),
      new PIXI.Rectangle(378, 564, 72, 72),
      new PIXI.Rectangle(460, 564, 72, 72),
    ],
    sea: [
      new PIXI.Rectangle(14, 664, 72, 72),
      new PIXI.Rectangle(96, 664, 72, 72),
      new PIXI.Rectangle(14, 746, 72, 72),
      new PIXI.Rectangle(14, 1316, 72, 72),
    ],
  }
  const [selectedZone, setSelectedZone] = useState<MapPoint | null>(null)
  const [zoom, setZoom] = useState(1)
  const [season, setSeason] = useState<SeasonMode>('summer')

  useEffect(() => {
    onTileSelectRef.current = onTileSelect
  }, [onTileSelect])

  useEffect(() => {
    layerRef.current = layer
    drawBase()
    renderZones()
  }, [layer])

  useEffect(() => {
    seasonRef.current = season
    drawBase()
    renderZones()
  }, [season])

  function palette() {
    if (seasonRef.current === 'spring') {
      return {
        sea: 0x16364a,
        seaGlow: 0x2f6a85,
        land: 0x738d57,
        landShadow: 0x4f643e,
        beach: 0xcab07e,
        forest: 0x476f45,
        highland: 0x7d7258,
        river: 0x7ab7d8,
        ink: 0xe8dfc6,
        accent: 0xd8c07f,
      }
    }
    if (seasonRef.current === 'autumn') {
      return {
        sea: 0x173347,
        seaGlow: 0x2b5e73,
        land: 0x7c7147,
        landShadow: 0x5e5233,
        beach: 0xd1a971,
        forest: 0x6a4e30,
        highland: 0x8c7d63,
        river: 0x83b2cd,
        ink: 0xf2dfbe,
        accent: 0xe2b160,
      }
    }
    if (seasonRef.current === 'winter') {
      return {
        sea: 0x102838,
        seaGlow: 0x305a72,
        land: 0x96a19d,
        landShadow: 0x68716d,
        beach: 0xd6d8d8,
        forest: 0x5d6f66,
        highland: 0xc7cfd4,
        river: 0x9bd7ea,
        ink: 0xf3f6f9,
        accent: 0xe8d7b1,
      }
    }

    return {
      sea: 0x14364a,
      seaGlow: 0x2b7484,
      land: 0x667d4d,
      landShadow: 0x475d36,
      beach: 0xc9a66d,
      forest: 0x335a3f,
      highland: 0x736550,
      river: 0x67b7dd,
      ink: 0xf0e5ca,
      accent: 0xdfb36f,
    }
  }

  function terrainColor(terrain: MapPoint['terrain']) {
    const colors = palette()
    if (terrain === 'river') return colors.river
    if (terrain === 'forest') return colors.forest
    if (terrain === 'highland') return colors.highland
    return colors.beach
  }

  function terrainLabel(terrain: MapPoint['terrain']) {
    if (terrain === 'river') return 'Fluvial'
    if (terrain === 'forest') return 'Forestier'
    if (terrain === 'highland') return 'Hautes terres'
    return 'Plaine'
  }

  function layerFillColor() {
    const colors = palette()
    if (layerRef.current === 'economic') return colors.landShadow
    if (layerRef.current === 'military') return 0x3d2d25
    return colors.sea
  }

  function toWorldX(tileX: number) {
    return GRID_MIN_X + (tileX / 99) * (GRID_MAX_X - GRID_MIN_X)
  }

  function toWorldY(tileY: number) {
    return GRID_MIN_Y + (tileY / 99) * (GRID_MAX_Y - GRID_MIN_Y)
  }

  function visibleZones(currentZoom: number) {
    let filtered: MapPoint[]
    const points = pointsRef.current

    if (currentZoom < 0.95) {
      filtered = points.filter((zone) => zone.type === 'castle' && zone.importance >= 3)
    } else if (currentZoom < 1.35) {
      filtered = points.filter((zone) => zone.type === 'castle')
    } else if (currentZoom < 1.75) {
      filtered = points.filter((zone) => zone.type === 'castle' || zone.importance >= 3)
    } else if (currentZoom < 2.2) {
      filtered = points.filter((zone) => zone.type === 'castle' || zone.importance >= 2)
    } else {
      filtered = points
    }

    const cellSize = currentZoom < 1.05
      ? 130
      : currentZoom < 1.45
        ? 94
        : currentZoom < 1.9
          ? 64
          : currentZoom < 2.55
            ? 40
            : 24

    const buckets = new Map<string, MapPoint>()

    for (const zone of filtered) {
      const wx = toWorldX(zone.tile_x)
      const wy = toWorldY(zone.tile_y)
      const key = `${Math.floor(wx / cellSize)}:${Math.floor(wy / cellSize)}`
      const current = buckets.get(key)
      if (!current) {
        buckets.set(key, zone)
        continue
      }

      const currentWeight = (current.type === 'castle' ? 10 : 0) + current.importance
      const nextWeight = (zone.type === 'castle' ? 10 : 0) + zone.importance
      if (nextWeight > currentWeight) buckets.set(key, zone)
    }

    return Array.from(buckets.values())
  }

  function clampPan() {
    const viewport = viewportRef.current
    const scale = baseScaleRef.current * zoomRef.current
    const scaledWidth = WORLD_WIDTH * scale
    const scaledHeight = WORLD_HEIGHT * scale
    const minX = viewport.width - scaledWidth - VIEW_PADDING
    const maxX = VIEW_PADDING
    const minY = viewport.height - scaledHeight - VIEW_PADDING
    const maxY = VIEW_PADDING

    panRef.current.x = scaledWidth + VIEW_PADDING * 2 <= viewport.width
      ? (viewport.width - scaledWidth) / 2
      : Math.min(maxX, Math.max(minX, panRef.current.x))

    panRef.current.y = scaledHeight + VIEW_PADDING * 2 <= viewport.height
      ? (viewport.height - scaledHeight) / 2
      : Math.min(maxY, Math.max(minY, panRef.current.y))
  }

  function applyViewTransform() {
    const world = worldRef.current
    if (!world) return
    clampPan()
    const scale = baseScaleRef.current * zoomRef.current
    world.scale.set(scale, scale)
    world.rotation = 0
    world.x = panRef.current.x
    world.y = panRef.current.y
  }

  function fitWorldToViewport() {
    const viewport = viewportRef.current
    const scaleX = (viewport.width - 40) / WORLD_WIDTH
    const scaleY = (viewport.height - 40) / WORLD_HEIGHT
    baseScaleRef.current = Math.max(0.52, Math.min(scaleX, scaleY))
    applyViewTransform()
  }

  function drawPolygon(graphics: PIXI.Graphics, points: Array<[number, number]>) {
    points.forEach(([x, y], index) => {
      const scaledX = x * MAP_SCALE
      const scaledY = y * MAP_SCALE
      if (index === 0) graphics.moveTo(scaledX, scaledY)
      else graphics.lineTo(scaledX, scaledY)
    })
    graphics.closePath()
  }

  function drawPolyline(graphics: PIXI.Graphics, points: Array<[number, number]>) {
    points.forEach(([x, y], index) => {
      const scaledX = x * MAP_SCALE
      const scaledY = y * MAP_SCALE
      if (index === 0) graphics.moveTo(scaledX, scaledY)
      else graphics.lineTo(scaledX, scaledY)
    })
  }

  function buildBlobPoints(cx: number, cy: number, rx: number, ry: number, seed: number, steps = 18) {
    const points: Array<[number, number]> = []
    for (let i = 0; i < steps; i += 1) {
      const t = (i / steps) * Math.PI * 2
      const wobbleA = Math.sin(seed * 0.17 + i * 1.13) * 0.18
      const wobbleB = Math.cos(seed * 0.11 + i * 0.91) * 0.12
      const jitter = 1 + wobbleA + wobbleB
      const x = cx + Math.cos(t) * rx * jitter
      const y = cy + Math.sin(t) * ry * (1 + wobbleA * 0.7)
      points.push([x, y])
    }
    return points
  }

  function drawBlob(graphics: PIXI.Graphics, points: Array<[number, number]>) {
    points.forEach(([x, y], index) => {
      if (index === 0) graphics.moveTo(x, y)
      else graphics.lineTo(x, y)
    })
    graphics.closePath()
  }

  function scatterPoints(cx: number, cy: number, rx: number, ry: number, seed: number, count: number) {
    const dots: Array<[number, number]> = []
    for (let i = 0; i < count; i += 1) {
      const angle = seed * 0.21 + i * 2.3999632297
      const radial = 0.22 + ((Math.sin(seed * 0.17 + i * 1.71) + 1) * 0.5) * 0.72
      dots.push([
        cx + Math.cos(angle) * rx * radial,
        cy + Math.sin(angle) * ry * radial,
      ])
    }
    return dots
  }

  function drawMountainGlyph(graphics: PIXI.Graphics, x: number, y: number, size: number, color: number) {
    graphics.lineStyle(2, 0x20160d, 0.55)
    graphics.beginFill(color, 0.94)
    graphics.moveTo(x, y + size * 0.55)
    graphics.lineTo(x + size * 0.45, y - size * 0.45)
    graphics.lineTo(x + size, y + size * 0.55)
    graphics.lineTo(x + size * 0.72, y + size * 0.1)
    graphics.lineTo(x + size * 0.5, y + size * 0.3)
    graphics.lineTo(x + size * 0.28, y + size * 0.04)
    graphics.closePath()
    graphics.endFill()
  }

  function drawTreeGlyph(graphics: PIXI.Graphics, x: number, y: number, size: number, color: number) {
    graphics.lineStyle(1, 0x152117, 0.55)
    graphics.beginFill(color, 0.92)
    graphics.drawPolygon([
      x, y - size,
      x + size * 0.82, y + size * 0.12,
      x - size * 0.82, y + size * 0.12,
    ])
    graphics.endFill()
    graphics.beginFill(0x5c4328, 0.88)
    graphics.drawRect(x - size * 0.12, y + size * 0.08, size * 0.24, size * 0.65)
    graphics.endFill()
  }

  function drawCastleMarker(marker: PIXI.Graphics, x: number, y: number, color: number, zoomLevel: number) {
    const size = zoomLevel > 2.1 ? 9 : 7
    marker.lineStyle(1.3, 0x0b1118, 0.92)
    marker.beginFill(color, 0.98)
    marker.drawRect(x - size, y - size * 0.78, size * 2, size * 1.5)
    marker.drawRect(x - size * 0.96, y - size * 1.4, size * 0.42, size * 0.86)
    marker.drawRect(x - size * 0.2, y - size * 1.52, size * 0.4, size * 0.98)
    marker.drawRect(x + size * 0.54, y - size * 1.36, size * 0.42, size * 0.82)
    marker.endFill()
  }

  function drawVillageMarker(marker: PIXI.Graphics, x: number, y: number, color: number, zoomLevel: number) {
    const size = zoomLevel > 2.2 ? 6.5 : zoomLevel > 1.7 ? 5.3 : 4.4
    marker.lineStyle(1, 0x0b1118, 0.85)
    marker.beginFill(color, 0.98)
    marker.drawRect(x - size * 0.58, y - size * 0.1, size * 1.16, size * 0.92)
    marker.endFill()
    marker.beginFill(0x7f4b32, 0.96)
    marker.drawPolygon([
      x - size * 0.82, y - size * 0.1,
      x, y - size,
      x + size * 0.82, y - size * 0.1,
    ])
    marker.endFill()
  }

  function drawMistBank(graphics: PIXI.Graphics, points: Array<[number, number, number]>, color: number, alpha: number) {
    graphics.beginFill(color, alpha)
    points.forEach(([x, y, radius]) => {
      graphics.drawCircle(x, y, radius)
    })
    graphics.endFill()
  }

  async function chooseTexturePack() {
    try {
      const sheetCheck = await fetch('/textures/exterior/sheet.png', { cache: 'no-store' })
      if (sheetCheck.ok) {
        atlasSheetPathRef.current = '/textures/exterior/sheet.png'
        texturesRef.current = {}
        return
      }
    } catch {
      // Continue with regular pack probing.
    }

    atlasSheetPathRef.current = null

    const packs = [
      { base: '/textures/exterior', exts: ['png', 'svg'] },
      { base: '/textures/medieval', exts: ['svg'] },
      { base: '/textures/8bit', exts: ['svg'] },
    ]

    const terrainTypes: TerrainTexType[] = ['plain', 'forest', 'highland', 'river', 'sea']

    for (const pack of packs) {
      for (const ext of pack.exts) {
        try {
          const checks = await Promise.all(
            terrainTypes.map(async (type) => {
              const url = `${pack.base}/${type}.${ext}`
              const response = await fetch(url, { cache: 'no-store' })
              return response.ok
            })
          )

          if (checks.every(Boolean)) {
            texturePathRef.current = {
              plain: `${pack.base}/plain.${ext}`,
              forest: `${pack.base}/forest.${ext}`,
              highland: `${pack.base}/highland.${ext}`,
              river: `${pack.base}/river.${ext}`,
              sea: `${pack.base}/sea.${ext}`,
            }
            texturesRef.current = {}
            return
          }
        } catch {
          // Ignore failed probes and continue to fallback packs.
        }
      }
    }
  }

  function getTerrainTexture(type: TerrainTexType, variant = 0) {
    const key = `${type}:${variant}`
    const cached = texturesRef.current[key]
    if (cached) return cached

    if (atlasSheetPathRef.current) {
      const baseTexture = PIXI.BaseTexture.from(atlasSheetPathRef.current)
      baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT
      baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST

      const frames = atlasFrames[type]
      const frame = frames[variant % frames.length]
      const texture = new PIXI.Texture(baseTexture, frame)
      texture.baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT
      texture.baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST
      texturesRef.current[key] = texture
      return texture
    }

    const texture = PIXI.Texture.from(texturePathRef.current[type])
    texture.baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT
    texture.baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST
    texturesRef.current[key] = texture
    return texture
  }

  function atlasBiomeForTerrain(type: TerrainTexType): AtlasBiome {
    if (type === 'sea') return 'ocean'
    if (type === 'river') return 'riverWater'
    if (type === 'highland') return seasonRef.current === 'winter' ? 'snow' : 'mountain'

    if (type === 'forest') {
      if (seasonRef.current === 'winter') return 'snow'
      return 'dryForest'
    }

    if (seasonRef.current === 'winter') return 'snow'
    if (seasonRef.current === 'autumn') return 'dryForest'
    return 'grass'
  }

  function getBiomeTexture(biome: AtlasBiome, variant = 0) {
    const key = `biome:${biome}:${variant}`
    const cached = texturesRef.current[key]
    if (cached) return cached

    if (atlasSheetPathRef.current) {
      const baseTexture = PIXI.BaseTexture.from(atlasSheetPathRef.current)
      baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT
      baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST

      const frames = atlasBiomeFrames[biome]
      const frame = frames[variant % frames.length]
      const texture = new PIXI.Texture(baseTexture, frame)
      texture.baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT
      texture.baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST
      texturesRef.current[key] = texture
      return texture
    }

    const mappedType: TerrainTexType =
      biome === 'ocean' ? 'sea'
        : biome === 'riverWater' ? 'river'
          : biome === 'mountain' ? 'highland'
            : biome === 'dryForest' ? 'forest'
              : 'plain'

    return getTerrainTexture(mappedType, variant)
  }

  function createPoiSprite(index: number) {
    if (!atlasSheetPathRef.current) return null

    const frame = atlasPoiFrames[index % atlasPoiFrames.length]
    const baseTexture = PIXI.BaseTexture.from(atlasSheetPathRef.current)
    baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST
    const texture = new PIXI.Texture(baseTexture, frame)
    texture.baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST
    const sprite = new PIXI.Sprite(texture)
    sprite.anchor.set(0.5, 0.76)
    return sprite
  }

  function drawBase() {
    const mapBase = mapBaseRef.current
    const landMask = landMaskRef.current
    const textureLayer = textureLayerRef.current
    const terrainLayer = terrainRef.current
    const riversLayer = riversRef.current
    const decorLayer = decorRef.current
    const cartographyLayer = cartographyRef.current
    if (!mapBase || !landMask || !textureLayer || !terrainLayer || !riversLayer || !decorLayer || !cartographyLayer) return

    const colors = palette()

    mapBase.clear()
    landMask.clear()
    textureLayer.removeChildren()
    terrainLayer.removeChildren()
    riversLayer.removeChildren()
    decorLayer.removeChildren()
    cartographyLayer.removeChildren()

    mapBase.beginFill(layerFillColor(), 1)
    mapBase.drawRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
    mapBase.endFill()

    const seaTexture = new PIXI.Graphics()
    seaTexture.beginTextureFill({
      texture: getBiomeTexture('ocean', 0),
      matrix: new PIXI.Matrix().scale(1.35, 1.35),
      alpha: 0.74,
    })
    seaTexture.drawRect(-180, -180, WORLD_WIDTH + 360, WORLD_HEIGHT + 360)
    seaTexture.endFill()
    textureLayer.addChild(seaTexture)

    const seaTextureDetail = new PIXI.Graphics()
    seaTextureDetail.beginTextureFill({
      texture: getBiomeTexture('ocean', 2),
      matrix: new PIXI.Matrix().translate(36, 22).scale(1.12, 1.12),
      alpha: 0.44,
    })
    seaTextureDetail.drawRect(-180, -180, WORLD_WIDTH + 360, WORLD_HEIGHT + 360)
    seaTextureDetail.endFill()
    textureLayer.addChild(seaTextureDetail)

    for (let i = 0; i < 4; i += 1) {
      const swell = new PIXI.Graphics()
      swell.lineStyle(24 - i * 4, colors.seaGlow, 0.12 - i * 0.018)
      swell.drawEllipse(WORLD_WIDTH * 0.52, WORLD_HEIGHT * 0.54, WORLD_WIDTH * (0.42 + i * 0.06), WORLD_HEIGHT * (0.34 + i * 0.05))
      textureLayer.addChild(swell)
    }

    landMask.beginFill(0xffffff, 1)
    WORLD_ISLANDS.forEach((island, islandIndex) => {
      drawPolygon(landMask, island.polygon)
    })
    landMask.endFill()

    textureLayer.mask = landMask
    terrainLayer.mask = landMask

    WORLD_ISLANDS.forEach((island) => {
      const islandFill = new PIXI.Graphics()
      islandFill.lineStyle(3, 0x18212a, 0.68)
      islandFill.beginFill(colors.land, island.role === 'heartland' ? 0.98 : 0.9)
      drawPolygon(islandFill, island.polygon)
      islandFill.endFill()
      terrainLayer.addChild(islandFill)

      const plainTexture = new PIXI.Graphics()
      const plainBiome = atlasBiomeForTerrain('plain')
      plainTexture.beginTextureFill({
        texture: getBiomeTexture(plainBiome, islandIndex),
        matrix: new PIXI.Matrix().scale(1.02, 1.02),
        alpha: island.role === 'heartland' ? 0.82 : 0.72,
      })
      drawPolygon(plainTexture, island.polygon)
      plainTexture.endFill()
      textureLayer.addChild(plainTexture)

      const plainTextureDetail = new PIXI.Graphics()
      const edgeBiome = island.role === 'horizon' ? 'beach' : plainBiome
      plainTextureDetail.beginTextureFill({
        texture: getBiomeTexture(edgeBiome, islandIndex + 2),
        matrix: new PIXI.Matrix().translate(16 * (islandIndex + 1), 11 * (islandIndex + 2)).scale(0.92, 0.92),
        alpha: island.role === 'heartland' ? 0.34 : 0.28,
      })
      drawPolygon(plainTextureDetail, island.polygon)
      plainTextureDetail.endFill()
      textureLayer.addChild(plainTextureDetail)

      const beachRing = new PIXI.Graphics()
      beachRing.lineStyle(10, colors.beach, island.role === 'heartland' ? 0.54 : 0.38)
      drawPolygon(beachRing, island.polygon)
      terrainLayer.addChild(beachRing)

      const beachTransition = new PIXI.Graphics()
      beachTransition.beginTextureFill({
        texture: getBiomeTexture('beach', islandIndex),
        matrix: new PIXI.Matrix().translate(22 * (islandIndex + 1), 16).scale(0.92, 0.92),
        alpha: island.role === 'heartland' ? 0.28 : 0.22,
      })
      drawPolygon(beachTransition, island.polygon)
      beachTransition.endFill()
      textureLayer.addChild(beachTransition)

      const coastShadow = new PIXI.Graphics()
      coastShadow.lineStyle(20, 0x0b1721, 0.12)
      drawPolygon(coastShadow, island.polygon)
      terrainLayer.addChild(coastShadow)
    })

    const seaRoutes = [
      [[180, 210], [285, 255], [405, 285], [538, 312], [690, 302], [858, 268], [980, 220]],
      [[132, 612], [244, 650], [372, 724], [518, 796], [670, 860], [842, 900], [988, 914]],
    ]

    seaRoutes.forEach((route) => {
      const routeGraphic = new PIXI.Graphics()
      routeGraphic.lineStyle(2, colors.ink, 0.22)
      drawPolyline(routeGraphic, route)
      cartographyLayer.addChild(routeGraphic)
    })

    WORLD_FORESTS.forEach((forest, forestIndex) => {
      const blobPoints = buildBlobPoints(
        forest.cx * MAP_SCALE,
        forest.cy * MAP_SCALE,
        forest.rx * MAP_SCALE,
        forest.ry * MAP_SCALE,
        forest.cx + forest.cy,
        20
      )

      const texturedForest = new PIXI.Graphics()
      const forestBiome = atlasBiomeForTerrain('forest')
      texturedForest.beginTextureFill({
        texture: getBiomeTexture(forestBiome, forestIndex),
        matrix: new PIXI.Matrix().scale(1.0, 1.0),
        alpha: 0.84,
      })
      drawBlob(texturedForest, blobPoints)
      texturedForest.endFill()
      textureLayer.addChild(texturedForest)

      const texturedForestDetail = new PIXI.Graphics()
      texturedForestDetail.beginTextureFill({
        texture: getBiomeTexture(forestBiome, forestIndex + 2),
        matrix: new PIXI.Matrix().translate(12 * (forestIndex + 1), 10 * (forestIndex + 2)).scale(0.9, 0.9),
        alpha: 0.38,
      })
      drawBlob(texturedForestDetail, blobPoints)
      texturedForestDetail.endFill()
      textureLayer.addChild(texturedForestDetail)

      const graphics = new PIXI.Graphics()
      graphics.beginFill(colors.forest, layerRef.current === 'economic' ? 0.52 : 0.34)
      drawBlob(graphics, blobPoints)
      graphics.endFill()
      terrainLayer.addChild(graphics)

      const trees = new PIXI.Graphics()
      scatterPoints(forest.cx * MAP_SCALE, forest.cy * MAP_SCALE, forest.rx * MAP_SCALE * 0.78, forest.ry * MAP_SCALE * 0.74, forest.cx + forest.cy, 18)
        .forEach(([x, y], index) => drawTreeGlyph(trees, x, y, 8 + (index % 3), colors.forest))
      terrainLayer.addChild(trees)
    })

    WORLD_HIGHLANDS.forEach((mountain, highlandIndex) => {
      const blobPoints = buildBlobPoints(
        mountain.cx * MAP_SCALE,
        mountain.cy * MAP_SCALE,
        mountain.rx * MAP_SCALE,
        mountain.ry * MAP_SCALE,
        mountain.cx * 3 + mountain.cy,
        22
      )

      const texturedHighland = new PIXI.Graphics()
      const highlandBiome = atlasBiomeForTerrain('highland')
      texturedHighland.beginTextureFill({
        texture: getBiomeTexture(highlandBiome, highlandIndex),
        matrix: new PIXI.Matrix().scale(1.0, 1.0),
        alpha: 0.86,
      })
      drawBlob(texturedHighland, blobPoints)
      texturedHighland.endFill()
      textureLayer.addChild(texturedHighland)

      const texturedHighlandDetail = new PIXI.Graphics()
      texturedHighlandDetail.beginTextureFill({
        texture: getBiomeTexture(highlandBiome, highlandIndex + 2),
        matrix: new PIXI.Matrix().translate(14 * (highlandIndex + 1), 8 * (highlandIndex + 2)).scale(0.92, 0.92),
        alpha: 0.4,
      })
      drawBlob(texturedHighlandDetail, blobPoints)
      texturedHighlandDetail.endFill()
      textureLayer.addChild(texturedHighlandDetail)

      const graphics = new PIXI.Graphics()
      graphics.beginFill(colors.highland, layerRef.current === 'military' ? 0.48 : 0.34)
      drawBlob(graphics, blobPoints)
      graphics.endFill()
      terrainLayer.addChild(graphics)

      const peaks = new PIXI.Graphics()
      scatterPoints(mountain.cx * MAP_SCALE, mountain.cy * MAP_SCALE, mountain.rx * MAP_SCALE * 0.62, mountain.ry * MAP_SCALE * 0.64, mountain.cx * 3 + mountain.cy, 12)
        .forEach(([x, y], index) => drawMountainGlyph(peaks, x - 10, y - 6, 18 + (index % 2) * 4, colors.highland))
      terrainLayer.addChild(peaks)
    })

    WORLD_RIVERS.forEach((river, riverIndex) => {
      const riverTexture = new PIXI.Graphics()
      riverTexture.lineStyle({
        width: 6 * MAP_SCALE,
        color: 0xffffff,
        alpha: 0.66,
        texture: getBiomeTexture('riverWater', riverIndex),
      })
      river.forEach(([x, y], index) => {
        const scaledX = x * MAP_SCALE
        const scaledY = y * MAP_SCALE
        if (index === 0) riverTexture.moveTo(scaledX, scaledY)
        else riverTexture.lineTo(scaledX, scaledY)
      })
      textureLayer.addChild(riverTexture)

      const graphics = new PIXI.Graphics()
      graphics.lineStyle(4 * MAP_SCALE, colors.river, 0.88)
      drawPolyline(graphics, river)
      riversLayer.addChild(graphics)

      const highlight = new PIXI.Graphics()
      highlight.lineStyle(1.5 * MAP_SCALE, 0xdff7ff, 0.34)
      drawPolyline(highlight, river)
      riversLayer.addChild(highlight)

      if (riverIndex % 2 === 0) {
        const swampPatch = new PIXI.Graphics()
        swampPatch.beginTextureFill({
          texture: getBiomeTexture('swamp', riverIndex),
          matrix: new PIXI.Matrix().translate(riverIndex * 18, riverIndex * 12).scale(1.05, 1.05),
          alpha: 0.35,
        })
        const anchor = river[Math.floor(river.length / 2)]
        swampPatch.drawCircle(anchor[0] * MAP_SCALE, anchor[1] * MAP_SCALE, 74)
        swampPatch.endFill()
        textureLayer.addChild(swampPatch)
      }
    })

    if (atlasSheetPathRef.current) {
      const decorationPoints = [
        [460, 470], [620, 340], [760, 610], [540, 760], [360, 680], [710, 430],
      ]

      decorationPoints.forEach(([x, y], index) => {
        const sprite = createPoiSprite(index)
        if (!sprite) return
        sprite.x = x * MAP_SCALE
        sprite.y = y * MAP_SCALE
        sprite.scale.set(0.85 + (index % 2) * 0.15)
        sprite.alpha = 0.82
        decorLayer.addChild(sprite)
      })
    }

    WORLD_LABELS.forEach((label) => {
      const fill = label.tone === 'sea' ? 0xc9d8df : label.tone === 'accent' ? colors.accent : colors.ink
      const text = new PIXI.Text(label.text, {
        fontFamily: 'Rajdhani, Arial',
        fontSize: label.tone === 'land' ? 18 : 15,
        fill,
        fontWeight: label.tone === 'land' ? '700' : '600',
        letterSpacing: label.tone === 'land' ? 1.6 : 1.1,
        stroke: 0x0f161b,
        strokeThickness: 3,
      })
      text.alpha = label.tone === 'sea' ? 0.5 : 0.78
      text.x = label.x * MAP_SCALE
      text.y = label.y * MAP_SCALE
      cartographyLayer.addChild(text)
    })

    const mist = new PIXI.Graphics()
    drawMistBank(
      mist,
      [
        [120, 90, 180], [280, 64, 140], [64, 222, 150], [3050, 118, 210], [3240, 238, 170],
        [88, 1620, 200], [244, 1820, 180], [3060, 2860, 260], [3230, 3040, 190], [208, 3070, 220],
      ],
      0xe7edf2,
      0.12
    )
    drawMistBank(
      mist,
      [
        [190, 134, 92], [344, 118, 76], [2980, 206, 88], [3148, 282, 78], [146, 2960, 98], [3008, 2984, 116],
      ],
      0xffffff,
      0.1
    )
    cartographyLayer.addChild(mist)

    const cloudSpecs = [
      { x: 160, y: 172, scale: 1.0, speed: 0.18, alpha: 0.08, amplitude: 10, phase: 0.3 },
      { x: 2920, y: 268, scale: 0.9, speed: -0.14, alpha: 0.07, amplitude: 12, phase: 1.9 },
      { x: 120, y: 2900, scale: 1.15, speed: 0.16, alpha: 0.08, amplitude: 8, phase: 2.4 },
      { x: 3050, y: 2880, scale: 1.02, speed: -0.12, alpha: 0.07, amplitude: 11, phase: 3.1 },
    ]

    cloudDriftRef.current = cloudSpecs.map((spec) => {
      const cloud = new PIXI.Graphics()
      const color = 0xf6fbff

      cloud.beginFill(color, spec.alpha)
      cloud.drawEllipse(0, 0, 110 * spec.scale, 34 * spec.scale)
      cloud.drawEllipse(-42 * spec.scale, 10 * spec.scale, 68 * spec.scale, 24 * spec.scale)
      cloud.drawEllipse(48 * spec.scale, 8 * spec.scale, 76 * spec.scale, 26 * spec.scale)
      cloud.endFill()

      cloud.x = spec.x
      cloud.y = spec.y
      cartographyLayer.addChild(cloud)

      return {
        sprite: cloud,
        speed: spec.speed,
        baseY: spec.y,
        amplitude: spec.amplitude,
        phase: spec.phase,
      }
    })
  }

  function pushFloatingText(x: number, y: number, text: string) {
    const feedbackLayer = feedbackRef.current
    const app = appRef.current
    if (!feedbackLayer || !app) return

    const label = new PIXI.Text(text, {
      fontFamily: 'Rajdhani, Arial',
      fontSize: 12,
      fill: 0xffd18a,
      fontWeight: 'bold',
    })

    label.x = x + 10
    label.y = y - 12
    feedbackLayer.addChild(label)

    let frames = 0
    const animate = () => {
      frames += 1
      label.y -= 0.34
      label.alpha = Math.max(0, 1 - frames / 55)
      if (frames >= 55) {
        app.ticker.remove(animate)
        feedbackLayer.removeChild(label)
        label.destroy()
      }
    }

    app.ticker.add(animate)
  }

  function renderZones() {
    const zonesLayer = zonesRef.current
    const labelsLayer = labelsRef.current
    const app = appRef.current
    if (!zonesLayer || !labelsLayer || !app) return

    const colors = palette()

    zonesLayer.removeChildren()
    labelsLayer.removeChildren()

    const currentZoom = zoomRef.current
    const zones = visibleZones(currentZoom)

    zones.forEach((zone) => {
      const marker = new PIXI.Graphics()
      const isCastle = zone.type === 'castle'
      const worldX = toWorldX(zone.tile_x)
      const worldY = toWorldY(zone.tile_y)
      const color = isCastle ? colors.accent : terrainColor(zone.terrain)

      if (isCastle) drawCastleMarker(marker, worldX, worldY, color, currentZoom)
      else drawVillageMarker(marker, worldX, worldY, color, currentZoom)

      if (layerRef.current === 'military' && isCastle) {
        marker.lineStyle(1, 0xd66b63, 0.25)
        marker.drawCircle(worldX, worldY, 22)
      } else if (zone.importance >= 3) {
        marker.lineStyle(1, colors.ink, 0.2)
        marker.drawCircle(worldX, worldY, 18)
      }

      marker.interactive = true
      marker.cursor = 'pointer'
      marker.on('click', () => {
        setSelectedZone(zone)
        onTileSelectRef.current?.({ x: zone.tile_x, y: zone.tile_y })

        if (layerRef.current === 'economic') pushFloatingText(worldX, worldY, '+32 appro')
        else if (layerRef.current === 'military') pushFloatingText(worldX, worldY, 'ordre projete')
        else pushFloatingText(worldX, worldY, isCastle ? 'bastion observe' : 'bourg sonde')
      })

      zonesLayer.addChild(marker)

      if (currentZoom >= 2.4 || (currentZoom >= 1.45 && isCastle)) {
        const label = new PIXI.Text(zone.name, {
          fontFamily: 'Rajdhani, Arial',
          fontSize: currentZoom >= 2.7 ? 13 : 11,
          fill: colors.ink,
          stroke: 0x10171d,
          strokeThickness: 3,
        })
        label.x = worldX + 10
        label.y = worldY - 10
        labelsLayer.addChild(label)
      }
    })

    app.render()
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container || appRef.current) return

    const viewportWidth = Math.max(900, Math.floor(container.clientWidth || 1180))
    const viewportHeight = Math.max(640, Math.min(820, window.innerHeight - 280))
    viewportRef.current = { width: viewportWidth, height: viewportHeight }

    const app = new PIXI.Application({
      width: viewportWidth,
      height: viewportHeight,
      backgroundColor: 0x0b1118,
      antialias: true,
    })
    appRef.current = app
    container.appendChild(app.view as HTMLCanvasElement)

    const world = new PIXI.Container()
    worldRef.current = world
    app.stage.addChild(world)

    mapBaseRef.current = new PIXI.Graphics()
    landMaskRef.current = new PIXI.Graphics()
    textureLayerRef.current = new PIXI.Container()
    terrainRef.current = new PIXI.Container()
    riversRef.current = new PIXI.Container()
    decorRef.current = new PIXI.Container()
    cartographyRef.current = new PIXI.Container()
    zonesRef.current = new PIXI.Container()
    labelsRef.current = new PIXI.Container()
    feedbackRef.current = new PIXI.Container()

    world.addChild(mapBaseRef.current)
    world.addChild(landMaskRef.current)
    world.addChild(textureLayerRef.current)
    world.addChild(terrainRef.current)
    world.addChild(riversRef.current)
    world.addChild(decorRef.current)
    world.addChild(cartographyRef.current)
    world.addChild(zonesRef.current)
    world.addChild(labelsRef.current)
    world.addChild(feedbackRef.current)

    fitWorldToViewport()
    void chooseTexturePack().then(() => {
      drawBase()
      renderZones()
    })

    const atmosphereTick = (delta: number) => {
      const t = performance.now() * 0.001
      cloudDriftRef.current.forEach((entry) => {
        entry.sprite.x += entry.speed * delta
        entry.sprite.y = entry.baseY + Math.sin(t + entry.phase) * entry.amplitude

        if (entry.sprite.x < -460) entry.sprite.x = WORLD_WIDTH + 420
        if (entry.sprite.x > WORLD_WIDTH + 460) entry.sprite.x = -420
      })
    }
    atmosphereTickerRef.current = atmosphereTick
    app.ticker.add(atmosphereTick)

    api.listMapPoints(3000).then((response) => {
      if (response.status === 200 && Array.isArray(response.body)) {
        pointsRef.current = response.body
        renderZones()
      }
    })

    const resize = () => {
      const nextWidth = Math.max(900, Math.floor(container.clientWidth || 1180))
      const nextHeight = Math.max(640, Math.min(820, window.innerHeight - 280))
      viewportRef.current = { width: nextWidth, height: nextHeight }
      app.renderer.resize(nextWidth, nextHeight)
      fitWorldToViewport()
      renderZones()
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      zoomRef.current = Math.min(4.2, Math.max(0.78, zoomRef.current + (event.deltaY < 0 ? 0.14 : -0.14)))
      setZoom(zoomRef.current)
      applyViewTransform()
      renderZones()
    }

    const onMouseDown = (event: MouseEvent) => {
      dragRef.current.dragging = true
      dragRef.current.lastX = event.clientX
      dragRef.current.lastY = event.clientY
    }

    const endDrag = () => {
      dragRef.current.dragging = false
    }

    const onMouseMove = (event: MouseEvent) => {
      if (!dragRef.current.dragging) return
      const dx = event.clientX - dragRef.current.lastX
      const dy = event.clientY - dragRef.current.lastY
      dragRef.current.lastX = event.clientX
      dragRef.current.lastY = event.clientY
      panRef.current.x += dx
      panRef.current.y += dy
      applyViewTransform()
      app.render()
    }

    const canvas = app.view as HTMLCanvasElement
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('mousedown', onMouseDown)
    canvas.addEventListener('mouseleave', endDrag)
    window.addEventListener('mouseup', endDrag)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('resize', resize)

    return () => {
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('mousedown', onMouseDown)
      canvas.removeEventListener('mouseleave', endDrag)
      window.removeEventListener('mouseup', endDrag)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', resize)
      if (atmosphereTickerRef.current) {
        app.ticker.remove(atmosphereTickerRef.current)
        atmosphereTickerRef.current = null
      }
      if (container.contains(app.view as HTMLCanvasElement)) {
        container.removeChild(app.view as HTMLCanvasElement)
      }
      app.destroy(true)
      appRef.current = null
    }
  }, [])

  const densityLabel = zoom < 0.95
    ? 'Forteresses majeures'
    : zoom < 1.35
      ? 'Reseau castral'
      : zoom < 1.75
        ? 'Centres regionaux'
        : zoom < 2.2
          ? 'Maille seigneuriale'
          : 'Implantations detaillees'

  const seasonLabel = season === 'spring'
    ? 'Printemps'
    : season === 'summer'
      ? 'Ete'
      : season === 'autumn'
        ? 'Automne'
        : 'Hiver'

  return (
    <div className="map-shell">
      <div className="map-toolbar">
        <span>Carte: grand archipel feodal</span>
        <span>Zoom: {Math.round(zoom * 100)}%</span>
        <span>Affichage: {densityLabel}</span>
        <span>Saison: {seasonLabel}</span>
        <span>Navigation: molette + glisser</span>
        <div className="map-season-switcher">
          <button className={`chip-btn ${season === 'spring' ? 'active' : ''}`} onClick={() => setSeason('spring')}>Printemps</button>
          <button className={`chip-btn ${season === 'summer' ? 'active' : ''}`} onClick={() => setSeason('summer')}>Ete</button>
          <button className={`chip-btn ${season === 'autumn' ? 'active' : ''}`} onClick={() => setSeason('autumn')}>Automne</button>
          <button className={`chip-btn ${season === 'winter' ? 'active' : ''}`} onClick={() => setSeason('winter')}>Hiver</button>
        </div>
      </div>
      <div className="map-legend">
        <div className="legend-item"><span className="legend-swatch swatch-castle" />Chateau majeur</div>
        <div className="legend-item"><span className="legend-swatch swatch-village" />Village ou bourg</div>
        <div className="legend-item"><span className="legend-swatch swatch-forest" />Foret</div>
        <div className="legend-item"><span className="legend-swatch swatch-relief" />Massif et collines</div>
        <div className="legend-item"><span className="legend-swatch swatch-river" />Fleuve</div>
        <div className="legend-item"><span className="legend-swatch swatch-plain" />Heartland central</div>
        <div className="legend-item"><span className="legend-swatch swatch-sea" />Iles lointaines jouables plus tard</div>
      </div>
      <div className="map-viewport" ref={containerRef} />
      {selectedZone && (
        <div className="tile-info">
          <p><strong>Zone:</strong> {selectedZone.name}</p>
          <p><strong>Type:</strong> {selectedZone.type === 'castle' ? 'Chateau' : 'Village'}</p>
          <p><strong>Terrain:</strong> {terrainLabel(selectedZone.terrain)}</p>
          <p><strong>Archetype:</strong> {selectedZone.archetype}</p>
          <p><strong>Coordonnees monde:</strong> ({Math.round(toWorldX(selectedZone.tile_x))}, {Math.round(toWorldY(selectedZone.tile_y))})</p>
          <p><strong>Coordonnees grille:</strong> ({selectedZone.tile_x}, {selectedZone.tile_y})</p>
          {playerInfo && (
            <div>
              <p><strong>Niveau:</strong> {playerInfo.level}</p>
              <p><strong>Influence:</strong> {playerInfo.influence}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
