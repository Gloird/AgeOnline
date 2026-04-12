/**
 * VillageViewer — Rendu PixiJS de la grille du village.
 *
 * Affiche le terrain, les bâtiments posés et le fantôme de placement.
 * L'hôtel de ville est toujours posé au centre et ne peut pas être déplacé.
 * Utilise les textures PNG du dossier /textures/village/.
 */
import React, { useEffect, useRef, useCallback } from 'react'
import * as PIXI from 'pixi.js'
import {
  GRID_COLS,
  GRID_ROWS,
  BUILDINGS,
  TERRAIN_LAYOUTS,
  canPlaceBuilding,
  type VillageTerrain,
  type BuildingKey,
  type PlacedBuilding,
  type CellType,
} from './villageData'

// ── Props ────────────────────────────────────────────────────────────

type VillageViewerProps = {
  terrain: VillageTerrain
  placedBuildings: PlacedBuilding[]
  selectedBuildingKey: BuildingKey | null
  onPlaceBuilding: (key: BuildingKey, col: number, row: number) => void
  onSelectPlacedBuilding: (id: string) => void
  /** Timestamp courant (ms) pour animer les chronomètres de construction. */
  now?: number
}

// ── Constantes de rendu ──────────────────────────────────────────────
const PADDING = 16
const GRID_LINE_ALPHA = 0.08

// ── Chemins des textures de cellules ────────────────────────────────
const CELL_TEXTURE_URLS: Record<CellType, string> = {
  ground: '/textures/village/cell_ground.png',
  water:  '/textures/village/cell_water.png',
  forest: '/textures/village/cell_forest.png',
  rock:   '/textures/village/cell_rock.png',
  swamp:  '/textures/village/cell_swamp.png',
  beach:  '/textures/village/cell_beach.png',
}

// ── Chemins du fond de terrain (par type de village) ────────────────
const TERRAIN_BG_URLS: Record<VillageTerrain, string> = {
  plain:     '/textures/village/village_bg_plain.png',
  forest:    '/textures/village/village_bg_forest.png',
  swamp:     '/textures/village/village_bg_swamp.png',
  seaside:   '/textures/village/village_bg_seaside.png',
  riverside: '/textures/village/village_bg_riverside.png',
}

// ── Chemin d'une texture de bâtiment ────────────────────────────────
function buildingTextureUrl(key: BuildingKey): string {
  return `/textures/village/building_${key}.png`
}

// ── Liste de toutes les URLs à précharger ────────────────────────────
function getAllTextureUrls(): string[] {
  const cells = Object.values(CELL_TEXTURE_URLS)
  const bgs = Object.values(TERRAIN_BG_URLS)
  const buildings = (Object.keys(BUILDINGS) as BuildingKey[]).map(buildingTextureUrl)
  // Dédoublonner (riverside pointe sur plain)
  return [...new Set([...cells, ...bgs, ...buildings])]
}

// ── Composant principal ──────────────────────────────────────────────

export function VillageViewer({
  terrain,
  placedBuildings,
  selectedBuildingKey,
  onPlaceBuilding,
  onSelectPlacedBuilding,
  now,
}: VillageViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<PIXI.Application | null>(null)
  const terrainLayerRef = useRef<PIXI.Container | null>(null)
  const buildingsLayerRef = useRef<PIXI.Container | null>(null)
  const ghostLayerRef = useRef<PIXI.Container | null>(null)
  const labelsLayerRef = useRef<PIXI.Container | null>(null)
  const cellSizeRef = useRef(48)
  const offsetRef = useRef({ x: 0, y: 0 })

  // Refs pour accéder aux props dans les callbacks PixiJS
  const terrainRef = useRef(terrain)
  const placedRef = useRef(placedBuildings)
  const selectedRef = useRef(selectedBuildingKey)
  const onPlaceRef = useRef(onPlaceBuilding)
  const onSelectRef = useRef(onSelectPlacedBuilding)
  const ghostPosRef = useRef<{ col: number; row: number } | null>(null)
  const nowRef = useRef(now ?? Date.now())

  useEffect(() => { terrainRef.current = terrain }, [terrain])
  useEffect(() => { placedRef.current = placedBuildings }, [placedBuildings])
  useEffect(() => { selectedRef.current = selectedBuildingKey }, [selectedBuildingKey])
  useEffect(() => { onPlaceRef.current = onPlaceBuilding }, [onPlaceBuilding])
  useEffect(() => { onSelectRef.current = onSelectPlacedBuilding }, [onSelectPlacedBuilding])
  // Mise à jour du timestamp courant et redessiner uniquement les bâtiments
  useEffect(() => {
    nowRef.current = now ?? Date.now()
    if (appRef.current) {
      drawBuildings()
      appRef.current.render()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now])

  // Calcul de la taille de cellule adaptée au conteneur
  const computeLayout = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    const cw = container.clientWidth
    const ch = container.clientHeight
    const maxCellW = Math.floor((cw - PADDING * 2) / GRID_COLS)
    const maxCellH = Math.floor((ch - PADDING * 2) / GRID_ROWS)
    cellSizeRef.current = Math.max(24, Math.min(maxCellW, maxCellH))
    const gridW = GRID_COLS * cellSizeRef.current
    const gridH = GRID_ROWS * cellSizeRef.current
    offsetRef.current = {
      x: Math.floor((cw - gridW) / 2),
      y: Math.floor((ch - gridH) / 2),
    }
  }, [])

  // Conversion position souris → cellule grille
  const mouseToGrid = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current
    if (!container) return null
    const rect = container.getBoundingClientRect()
    const mx = clientX - rect.left - offsetRef.current.x
    const my = clientY - rect.top - offsetRef.current.y
    const col = Math.floor(mx / cellSizeRef.current)
    const row = Math.floor(my / cellSizeRef.current)
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null
    return { col, row }
  }, [])

  // ── Dessin du terrain ─────────────────────────────────────────────
  const drawTerrain = useCallback(() => {
    const layer = terrainLayerRef.current
    if (!layer) return
    layer.removeChildren()

    const layout = TERRAIN_LAYOUTS[terrainRef.current]
    const cs = cellSizeRef.current
    const ox = offsetRef.current.x
    const oy = offsetRef.current.y
    const gridW = GRID_COLS * cs
    const gridH = GRID_ROWS * cs

    // Fond de terrain : image pleine couvrant toute la grille
    const bgTex = PIXI.Texture.from(TERRAIN_BG_URLS[terrainRef.current])
    const bg = new PIXI.Sprite(bgTex)
    bg.x = ox
    bg.y = oy
    bg.width = gridW
    bg.height = gridH
    layer.addChild(bg)

    // Cellules individuelles en overlay
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const cellType = layout[row][col]
        if (cellType === 'ground') continue // le fond couvre déjà les cases herbe

        const px = ox + col * cs
        const py = oy + row * cs

        const cellTex = PIXI.Texture.from(CELL_TEXTURE_URLS[cellType])
        const sprite = new PIXI.Sprite(cellTex)
        sprite.x = px
        sprite.y = py
        sprite.width = cs
        sprite.height = cs
        layer.addChild(sprite)
      }
    }

    // Lignes de grille subtiles par-dessus
    const grid = new PIXI.Graphics()
    grid.lineStyle(0.5, 0x000000, GRID_LINE_ALPHA)
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        grid.drawRect(ox + col * cs, oy + row * cs, cs, cs)
      }
    }
    layer.addChild(grid)
  }, [])

  // ── Dessin des bâtiments ──────────────────────────────────────────
  const drawBuildings = useCallback(() => {
    const layer = buildingsLayerRef.current
    const labels = labelsLayerRef.current
    if (!layer || !labels) return
    layer.removeChildren()
    labels.removeChildren()

    const cs = cellSizeRef.current
    const ox = offsetRef.current.x
    const oy = offsetRef.current.y

    for (const building of placedRef.current) {
      const def = BUILDINGS[building.key]
      if (!def) continue

      const px = ox + building.x * cs
      const py = oy + building.y * cs
      const w = def.size[0] * cs
      const h = def.size[1] * cs
      const pad = 2

      // Ombre légère sous le bâtiment
      const shadow = new PIXI.Graphics()
      shadow.beginFill(0x000000, 0.18)
      shadow.drawRoundedRect(px + pad + 2, py + pad + 2, w - pad * 2, h - pad * 2, 4)
      shadow.endFill()
      layer.addChild(shadow)

      // Sprite du bâtiment
      const tex = PIXI.Texture.from(buildingTextureUrl(building.key))
      const sprite = new PIXI.Sprite(tex)
      sprite.x = px + pad
      sprite.y = py + pad
      sprite.width = w - pad * 2
      sprite.height = h - pad * 2
      sprite.interactive = true
      sprite.cursor = def.movable ? 'pointer' : 'default'
      sprite.hitArea = new PIXI.Rectangle(0, 0, w - pad * 2, h - pad * 2)
      sprite.on('click', (e: PIXI.FederatedPointerEvent) => {
        e.stopPropagation()
        onSelectRef.current(building.id)
      })
      layer.addChild(sprite)

      // Overlay + barre de progression si en cours de construction
      const tsNow = nowRef.current
      if (building.constructingUntil && building.constructingUntil > tsNow) {
        const remainMs = building.constructingUntil - tsNow
        const totalMs = (building.buildDuration ?? def.buildTime) * 1000
        const progress = totalMs > 0 ? Math.max(0, Math.min(1, 1 - remainMs / totalMs)) : 0

        // Assombrissement semi-transparent
        const overlay = new PIXI.Graphics()
        overlay.beginFill(0x000000, 0.52)
        overlay.drawRoundedRect(px + pad, py + pad, w - pad * 2, h - pad * 2, 4)
        overlay.endFill()
        layer.addChild(overlay)

        // Barre de progression en bas du bâtiment
        const barH = 5
        const barY = py + h - pad - barH - 1
        const barW = w - pad * 2
        const bar = new PIXI.Graphics()
        // Fond gris
        bar.beginFill(0x222222, 0.85)
        bar.drawRect(px + pad, barY, barW, barH)
        bar.endFill()
        // Remplissage vert proportionnel à la progression
        if (progress > 0) {
          bar.beginFill(0x4caf50, 0.95)
          bar.drawRect(px + pad, barY, Math.max(2, barW * progress), barH)
          bar.endFill()
        }
        layer.addChild(bar)

        // Icône de chantier au centre
        const icon = new PIXI.Text('🏗', {
          fontSize: Math.max(10, Math.min(cs * 0.36, 20)),
        })
        icon.anchor.set(0.5, 0.5)
        icon.x = px + w / 2
        icon.y = py + (h - pad * 2) / 2 + pad
        labels.addChild(icon)
      }

      // Badge de niveau (si > 1)
      if (building.level > 1) {
        const lvl = new PIXI.Text(`${building.level}`, {
          fontFamily: 'Rajdhani, Arial',
          fontSize: 10,
          fill: 0xffffff,
          fontWeight: 'bold',
          stroke: 0x000000,
          strokeThickness: 2,
        })
        lvl.x = px + w - 12
        lvl.y = py + 2
        labels.addChild(lvl)
      }
    }
  }, [])

  // ── Dessin du fantôme de placement ────────────────────────────────
  const drawGhost = useCallback(() => {
    const layer = ghostLayerRef.current
    if (!layer) return
    layer.removeChildren()

    const ghost = ghostPosRef.current
    const key = selectedRef.current
    if (!ghost || !key) return

    const def = BUILDINGS[key]
    const cs = cellSizeRef.current
    const ox = offsetRef.current.x
    const oy = offsetRef.current.y
    const px = ox + ghost.col * cs
    const py = oy + ghost.row * cs
    const w = def.size[0] * cs
    const h = def.size[1] * cs

    const valid = canPlaceBuilding(terrainRef.current, placedRef.current, key, ghost.col, ghost.row)
    const color = valid ? 0x53c8ba : 0xd66b63
    const alpha = valid ? 0.45 : 0.35

    const g = new PIXI.Graphics()
    g.beginFill(color, alpha)
    g.lineStyle(2, color, 0.8)
    g.drawRoundedRect(px + 1, py + 1, w - 2, h - 2, 4)
    g.endFill()
    layer.addChild(g)
  }, [])

  // ── Redessiner tout ───────────────────────────────────────────────
  const redrawAll = useCallback(() => {
    drawTerrain()
    drawBuildings()
    drawGhost()
    appRef.current?.render()
  }, [drawTerrain, drawBuildings, drawGhost])

  // Redessiner quand les props changent
  useEffect(() => { redrawAll() }, [terrain, placedBuildings, selectedBuildingKey, redrawAll])

  // ── Initialisation PixiJS ──────────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current
    if (!container || appRef.current) return

    computeLayout()

    const cw = Math.max(400, Math.floor(container.clientWidth))
    const ch = Math.max(300, Math.floor(container.clientHeight))

    const app = new PIXI.Application({
      width: cw,
      height: ch,
      backgroundColor: 0x0e1a24,
      antialias: true,
    })
    appRef.current = app
    container.appendChild(app.view as HTMLCanvasElement)

    // Calques ordonnés
    terrainLayerRef.current = new PIXI.Container()
    buildingsLayerRef.current = new PIXI.Container()
    ghostLayerRef.current = new PIXI.Container()
    labelsLayerRef.current = new PIXI.Container()

    app.stage.addChild(terrainLayerRef.current)
    app.stage.addChild(buildingsLayerRef.current)
    app.stage.addChild(ghostLayerRef.current)
    app.stage.addChild(labelsLayerRef.current)

    // Préchargement de toutes les textures avant le premier rendu
    Promise.all(getAllTextureUrls().map((url) => PIXI.Assets.load(url)))
      .then(() => {
        drawTerrain()
        drawBuildings()
        app.render()
      })
      .catch(() => {
        // En cas d'erreur de chargement, on rend quand même ce qui est disponible
        drawTerrain()
        drawBuildings()
        app.render()
      })

    // Interactions souris
    const canvas = app.view as HTMLCanvasElement

    const onMouseMove = (e: MouseEvent) => {
      const pos = mouseToGrid(e.clientX, e.clientY)
      if (!pos) {
        if (ghostPosRef.current) {
          ghostPosRef.current = null
          drawGhost()
          app.render()
        }
        return
      }
      if (!ghostPosRef.current || ghostPosRef.current.col !== pos.col || ghostPosRef.current.row !== pos.row) {
        ghostPosRef.current = pos
        drawGhost()
        app.render()
      }
    }

    const onClick = (e: MouseEvent) => {
      const pos = mouseToGrid(e.clientX, e.clientY)
      const key = selectedRef.current
      if (!pos || !key) return

      if (canPlaceBuilding(terrainRef.current, placedRef.current, key, pos.col, pos.row)) {
        onPlaceRef.current(key, pos.col, pos.row)
      }
    }

    canvas.addEventListener('mousemove', onMouseMove)
    canvas.addEventListener('click', onClick)

    // Redimensionnement
    const resizeObserver = new ResizeObserver(() => {
      const nw = Math.max(400, Math.floor(container.clientWidth))
      const nh = Math.max(300, Math.floor(container.clientHeight))
      app.renderer.resize(nw, nh)
      computeLayout()
      redrawAll()
    })
    resizeObserver.observe(container)

    return () => {
      canvas.removeEventListener('mousemove', onMouseMove)
      canvas.removeEventListener('click', onClick)
      resizeObserver.disconnect()
      if (container.contains(app.view as HTMLCanvasElement)) {
        container.removeChild(app.view as HTMLCanvasElement)
      }
      app.destroy(true)
      appRef.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div className="village-viewport" ref={containerRef} />
}
