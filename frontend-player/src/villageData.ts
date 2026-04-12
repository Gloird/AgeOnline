/**
 * Données de configuration du village : bâtiments, terrains, grille de placement.
 *
 * Chaque village possède une grille de 16×12 cellules.
 * Le terrain détermine l'apparence du fond et les emplacements constructibles.
 * Tous les villages, quel que soit leur type, peuvent produire bois, nourriture et pierre
 * via les bâtiments universels (scierie, ferme, carrière).
 */

// ── Dimensions de la grille ──────────────────────────────────────────
export const GRID_COLS = 16
export const GRID_ROWS = 12

// ── Types ────────────────────────────────────────────────────────────

/** Type de terrain du village (détermine le fond et les contraintes). */
export type VillageTerrain = 'plain' | 'forest' | 'swamp' | 'seaside' | 'riverside'

/** Type de cellule sur la grille. */
export type CellType = 'ground' | 'water' | 'forest' | 'rock' | 'swamp' | 'beach'

/** Clé de bâtiment. */
export type BuildingKey =
  | 'townhall'
  | 'farm'
  | 'lumbermill'
  | 'quarry'
  | 'church'
  | 'market'
  | 'barracks'
  | 'blacksmith'
  | 'granary'
  | 'house'
  | 'fishing_hut'
  | 'hunter_lodge'
  | 'woodcutter'

/** Types de ressources. */
export type ResourceType = 'wood' | 'stone' | 'food' | 'gold' | 'faith'

/** Contrainte de placement pour les bâtiments spéciaux. */
export type BuildingConstraint = 'near_water' | 'near_forest' | null

/** Définition d'un bâtiment. */
export type BuildingDef = {
  key: BuildingKey
  size: [number, number]
  cost: { wood: number; stone: number; gold?: number }
  production: Partial<Record<ResourceType, number>>
  /** Capacité de stockage des ressources apportée par ce bâtiment. */
  storage: Partial<Record<ResourceType, number>>
  /** Nombre de slots de population ajoutés par ce bâtiment. */
  populationSlots: number
  constraint: BuildingConstraint
  movable: boolean
  color: number
  /** Temps de base de construction en secondes (0 = instantané). */
  buildTime: number
}

/** Instance de bâtiment posé sur la grille. */
export type PlacedBuilding = {
  id: string
  key: BuildingKey
  x: number
  y: number
  level: number
  /** Timestamp ms de fin de construction, absent = terminé. */
  constructingUntil?: number
  /** Durée effective de construction en secondes (pour la barre de progression). */
  buildDuration?: number
}

// ── Position par défaut de l'hôtel de ville ──────────────────────────
export const TOWNHALL_POS = { x: 7, y: 5 }

// ── Définitions des bâtiments ────────────────────────────────────────

export const BUILDINGS: Record<BuildingKey, BuildingDef> = {
  townhall: {
    key: 'townhall',
    size: [2, 2],
    cost: { wood: 0, stone: 0 },
    production: {},
    storage: { wood: 100, stone: 100, food: 100, gold: 50 },
    populationSlots: 20,
    constraint: null,
    movable: false,
    color: 0xdfb36f,
    buildTime: 0,
  },
  farm: {
    key: 'farm',
    size: [2, 1],
    cost: { wood: 30, stone: 10 },
    production: { food: 5 },
    storage: { food: 150 },
    populationSlots: 0,
    constraint: null,
    movable: true,
    color: 0xc8b44a,
    buildTime: 60,
  },
  lumbermill: {
    key: 'lumbermill',
    size: [1, 1],
    cost: { wood: 20, stone: 30 },
    production: { wood: 6 },
    storage: { wood: 150 },
    populationSlots: 0,
    constraint: null,
    movable: true,
    color: 0x8b6b3a,
    buildTime: 90,
  },
  quarry: {
    key: 'quarry',
    size: [1, 1],
    cost: { wood: 25, stone: 15 },
    production: { stone: 6 },
    storage: { stone: 150 },
    populationSlots: 0,
    constraint: null,
    movable: true,
    color: 0x7a7a7a,
    buildTime: 90,
  },
  house: {
    key: 'house',
    size: [1, 1],
    cost: { wood: 15, stone: 10 },
    production: {},
    storage: {},
    populationSlots: 10,
    constraint: null,
    movable: true,
    color: 0xa67b5a,
    buildTime: 45,
  },
  church: {
    key: 'church',
    size: [1, 2],
    cost: { wood: 40, stone: 60 },
    production: { faith: 3 },
    storage: { faith: 100 },
    populationSlots: 0,
    constraint: null,
    movable: true,
    color: 0xe0d8c0,
    buildTime: 180,
  },
  market: {
    key: 'market',
    size: [2, 1],
    cost: { wood: 35, stone: 25 },
    production: { gold: 4 },
    storage: { gold: 200 },
    populationSlots: 0,
    constraint: null,
    movable: true,
    color: 0xd88a3a,
    buildTime: 120,
  },
  barracks: {
    key: 'barracks',
    size: [2, 2],
    cost: { wood: 50, stone: 40 },
    production: {},
    storage: {},
    populationSlots: 0,
    constraint: null,
    movable: true,
    color: 0x8a3a3a,
    buildTime: 240,
  },
  blacksmith: {
    key: 'blacksmith',
    size: [1, 1],
    cost: { wood: 30, stone: 50 },
    production: {},
    storage: {},
    populationSlots: 0,
    constraint: null,
    movable: true,
    color: 0x5a5a6a,
    buildTime: 150,
  },
  granary: {
    key: 'granary',
    size: [2, 1],
    cost: { wood: 40, stone: 20 },
    production: { food: 2 },
    storage: { food: 400 },
    populationSlots: 0,
    constraint: null,
    movable: true,
    color: 0xc8a848,
    buildTime: 120,
  },
  fishing_hut: {
    key: 'fishing_hut',
    size: [1, 1],
    cost: { wood: 20, stone: 5 },
    production: { food: 7 },
    storage: { food: 120 },
    populationSlots: 0,
    constraint: 'near_water',
    movable: true,
    color: 0x4a8a9a,
    buildTime: 60,
  },
  hunter_lodge: {
    key: 'hunter_lodge',
    size: [1, 1],
    cost: { wood: 25, stone: 10 },
    production: { food: 6 },
    storage: { food: 120 },
    populationSlots: 0,
    constraint: 'near_forest',
    movable: true,
    color: 0x4a6a3a,
    buildTime: 75,
  },
  woodcutter: {
    key: 'woodcutter',
    size: [1, 1],
    cost: { wood: 15, stone: 10 },
    production: { wood: 8 },
    storage: { wood: 120 },
    populationSlots: 0,
    constraint: 'near_forest',
    movable: true,
    color: 0x7a4a2a,
    buildTime: 60,
  },
}

// ── Effets de recherche sur la capacité de stockage ─────────────────

/**
 * Un effet peut être :
 * - `per_building` : bonus fixe par bâtiment du type indiqué.
 * - `global_multiplier` : pourcentage supplémentaire appliqué à tout le stockage d'une ressource.
 */
export type StorageEffect =
  | { type: 'per_building'; key: BuildingKey; resource: ResourceType; bonus: number }
  | { type: 'global_multiplier'; resource: ResourceType; multiplier: number }

/**
 * Effets sur la capacité de stockage par identifiant de recherche débloquée.
 * Chaque entrée correspond à un nœud de `researchData.ts`.
 */
export const RESEARCH_STORAGE_EFFECTS: Record<string, StorageEffect[]> = {
  // Grenier amélioré : +100 nourriture par grenier
  granary_upgrade:   [{ type: 'per_building', key: 'granary',    resource: 'food',  bonus: 100 }],
  // Extension de stockage : +50 % sur bois, pierre, nourriture, or
  storage_expansion: [
    { type: 'global_multiplier', resource: 'wood',  multiplier: 0.5 },
    { type: 'global_multiplier', resource: 'stone', multiplier: 0.5 },
    { type: 'global_multiplier', resource: 'food',  multiplier: 0.5 },
    { type: 'global_multiplier', resource: 'gold',  multiplier: 0.5 },
  ],
  // Scierie avancée : +80 bois par scierie
  advanced_sawmill:  [{ type: 'per_building', key: 'lumbermill', resource: 'wood',  bonus: 80 }],
  // Carrière avancée : +80 pierre par carrière
  advanced_quarry:   [{ type: 'per_building', key: 'quarry',     resource: 'stone', bonus: 80 }],
  // Irrigation : +50 nourriture par ferme
  irrigation:        [{ type: 'per_building', key: 'farm',       resource: 'food',  bonus: 50 }],
  // Commerce : +100 or par marché
  commerce:          [{ type: 'per_building', key: 'market',     resource: 'gold',  bonus: 100 }],
}

// ── Couleurs des cellules de terrain ─────────────────────────────────

export const CELL_COLORS: Record<CellType, number> = {
  ground: 0x5a8a3a,
  water: 0x2a6a9a,
  forest: 0x2a5a2f,
  rock: 0x6a6a6a,
  swamp: 0x4a5a32,
  beach: 0xc9a66d,
}

/** Variante de vert pour le sol selon le terrain du village. */
export const GROUND_TINTS: Record<VillageTerrain, number> = {
  plain: 0x5a8a3a,
  forest: 0x4a7a42,
  seaside: 0x5a8a4a,
  riverside: 0x4a8a48,
  swamp: 0x5a7a3a,
}

// ── Grilles de terrain (16 colonnes × 12 lignes) ────────────────────
// 0 = ground, 1 = water, 2 = forest, 3 = rock, 4 = swamp, 5 = beach

const CELL_MAP: CellType[] = ['ground', 'water', 'forest', 'rock', 'swamp', 'beach']

const LAYOUT_PLAIN = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3],
]

const LAYOUT_FOREST = [
  [2,2,2,2,2,0,0,0,0,0,0,2,2,2,2,2],
  [2,2,2,0,0,0,0,0,0,0,0,0,0,2,2,2],
  [2,2,0,0,0,0,0,0,0,0,0,0,0,0,2,2],
  [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [2,2,0,0,0,0,0,0,0,0,0,0,0,0,2,2],
  [2,2,2,0,0,0,0,0,0,0,0,0,0,2,2,2],
  [2,2,2,2,0,0,0,0,0,0,0,0,2,2,2,2],
  [2,2,2,2,2,0,0,0,0,0,0,2,2,2,2,2],
]

const LAYOUT_SEASIDE = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
]

const LAYOUT_RIVERSIDE = [
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
]

const LAYOUT_SWAMP = [
  [4,4,0,0,0,0,0,1,1,0,0,0,0,0,4,4],
  [4,0,0,0,0,0,0,0,1,0,0,0,0,0,0,4],
  [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0],
  [0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,1,1,0,0,0,0,0,0,0,0,0,0,0,4,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0],
  [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0],
  [4,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0],
  [4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [0,4,0,0,0,0,0,0,0,0,0,0,0,0,4,4],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,4],
]

const RAW_LAYOUTS: Record<VillageTerrain, number[][]> = {
  plain: LAYOUT_PLAIN,
  forest: LAYOUT_FOREST,
  seaside: LAYOUT_SEASIDE,
  riverside: LAYOUT_RIVERSIDE,
  swamp: LAYOUT_SWAMP,
}

/** Grilles de terrain résolues en CellType. */
export const TERRAIN_LAYOUTS: Record<VillageTerrain, CellType[][]> =
  Object.fromEntries(
    Object.entries(RAW_LAYOUTS).map(([terrain, grid]) => [
      terrain,
      grid.map((row) => row.map((code) => CELL_MAP[code])),
    ])
  ) as Record<VillageTerrain, CellType[][]>

// ── Fonctions utilitaires ────────────────────────────────────────────

/** Retourne le type de cellule à une position donnée. */
export function getCellType(terrain: VillageTerrain, col: number, row: number): CellType {
  const layout = TERRAIN_LAYOUTS[terrain]
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return 'water'
  return layout[row][col]
}

/** Vérifie si une cellule adjacente (y compris diagonales) au rectangle est du type donné. */
export function isAdjacentToCellType(
  terrain: VillageTerrain,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  targetType: CellType | CellType[],
): boolean {
  const types = Array.isArray(targetType) ? targetType : [targetType]
  for (let dy = -1; dy <= bh; dy++) {
    for (let dx = -1; dx <= bw; dx++) {
      // On ne teste que les cellules en bordure (pas celles à l'intérieur du rectangle)
      if (dx >= 0 && dx < bw && dy >= 0 && dy < bh) continue
      const cell = getCellType(terrain, bx + dx, by + dy)
      if (types.includes(cell)) return true
    }
  }
  return false
}

/** Vérifie si un bâtiment peut être placé à la position donnée. */
export function canPlaceBuilding(
  terrain: VillageTerrain,
  placed: PlacedBuilding[],
  buildingKey: BuildingKey,
  col: number,
  row: number,
): boolean {
  const def = BUILDINGS[buildingKey]
  const [bw, bh] = def.size

  // Vérifier que toutes les cellules sont dans la grille et sont constructibles
  for (let dy = 0; dy < bh; dy++) {
    for (let dx = 0; dx < bw; dx++) {
      const cell = getCellType(terrain, col + dx, row + dy)
      if (cell !== 'ground') return false
    }
  }

  // Vérifier qu'aucun bâtiment existant ne chevauche
  for (const existing of placed) {
    const eDef = BUILDINGS[existing.key]
    const [ew, eh] = eDef.size
    const overlapX = col < existing.x + ew && col + bw > existing.x
    const overlapY = row < existing.y + eh && row + bh > existing.y
    if (overlapX && overlapY) return false
  }

  // Vérifier les contraintes de proximité
  if (def.constraint === 'near_water') {
    if (!isAdjacentToCellType(terrain, col, row, bw, bh, ['water', 'swamp', 'beach'])) return false
  }
  if (def.constraint === 'near_forest') {
    if (!isAdjacentToCellType(terrain, col, row, bw, bh, 'forest')) return false
  }

  return true
}

/** Mappe un terrain de la carte vers un terrain de village. */
export function mapTerrainToVillage(mapTerrain?: string): VillageTerrain {
  if (mapTerrain === 'forest') return 'forest'
  if (mapTerrain === 'river') return 'riverside'
  if (mapTerrain === 'highland') return 'plain'
  return 'plain'
}

/** Calcule la production totale des bâtiments dont la construction est terminée. */
export function computeProduction(placed: PlacedBuilding[], now = Date.now()): Record<ResourceType, number> {
  const totals: Record<ResourceType, number> = { wood: 0, stone: 0, food: 0, gold: 0, faith: 0 }
  for (const b of placed) {
    // Ignorer les bâtiments encore en construction
    if (b.constructingUntil && b.constructingUntil > now) continue
    const def = BUILDINGS[b.key]
    if (!def) continue
    for (const [res, amount] of Object.entries(def.production)) {
      totals[res as ResourceType] += (amount ?? 0) * b.level
    }
  }
  return totals
}

/** Convertit le format backend (map plate) vers un tableau PlacedBuilding. */
export function parseBuildingsFromBackend(
  raw: Record<string, { key?: string; x?: number; y?: number; level?: number; constructing_until?: number }> | undefined,
): PlacedBuilding[] {
  if (!raw) return [{ id: 'townhall_0', key: 'townhall', x: TOWNHALL_POS.x, y: TOWNHALL_POS.y, level: 1 }]

  const result: PlacedBuilding[] = []
  for (const [id, data] of Object.entries(raw)) {
    if (data.key && typeof data.x === 'number' && typeof data.y === 'number') {
      // constructing_until est un timestamp Unix en secondes côté backend → convertir en ms
      const constructingUntil = typeof data.constructing_until === 'number'
        ? data.constructing_until * 1000
        : undefined

      result.push({
        id,
        key: data.key as BuildingKey,
        x: data.x,
        y: data.y,
        level: data.level ?? 1,
        constructingUntil,
        buildDuration: constructingUntil !== undefined
          ? Math.round((constructingUntil - Date.now()) / 1000 + (BUILDINGS[data.key as BuildingKey]?.buildTime ?? 0))
          : undefined,
      })
    }
  }

  // S'assurer que l'hôtel de ville est toujours présent
  if (!result.some((b) => b.key === 'townhall')) {
    result.unshift({ id: 'townhall_0', key: 'townhall', x: TOWNHALL_POS.x, y: TOWNHALL_POS.y, level: 1 })
  }

  return result
}

/** Convertit un tableau PlacedBuilding vers le format backend (map plate). */
export function serializeBuildingsForBackend(
  placed: PlacedBuilding[],
): Record<string, object> {
  const result: Record<string, object> = {}
  for (const b of placed) {
    result[b.id] = { key: b.key, x: b.x, y: b.y, level: b.level }
  }
  return result
}

/**
 * Calcule le temps de construction effectif en secondes.
 * Chaque bâtiment déjà présent dans le village augmente le temps de 20 %.
 * @param baseSec    Temps de base (secondes) défini sur le bâtiment
 * @param builtCount Nombre de bâtiments déjà construits (hors hôtel de ville)
 */
export function computeBuildTime(baseSec: number, builtCount: number): number {
  if (baseSec === 0) return 0
  return Math.round(baseSec * (1 + builtCount * 0.2))
}

/**
 * Calcule la capacité de stockage totale du village en tenant compte
 * des bâtiments terminés et des recherches débloquées.
 * @param placed       Bâtiments présents dans le village
 * @param researched   Identifiants de recherche débloqués par le joueur
 * @param now          Timestamp courant (ms) — exclut les bâtiments en construction
 */
export function computeStorageCapacity(
  placed: PlacedBuilding[],
  researched: Set<string> = new Set(),
  now = Date.now(),
): Record<ResourceType, number> {
  const totals: Record<ResourceType, number> = { wood: 0, stone: 0, food: 0, gold: 0, faith: 0 }
  const countByKey: Partial<Record<BuildingKey, number>> = {}

  // Cumul du stockage de base des bâtiments terminés
  for (const b of placed) {
    if (b.constructingUntil && b.constructingUntil > now) continue
    const def = BUILDINGS[b.key]
    if (!def) continue
    for (const [res, amount] of Object.entries(def.storage)) {
      totals[res as ResourceType] += amount ?? 0
    }
    countByKey[b.key] = (countByKey[b.key] ?? 0) + 1
  }

  // Calcul des bonus par bâtiment et multiplicateurs globaux issus des recherches
  const perBuildingBonuses: Partial<Record<BuildingKey, Partial<Record<ResourceType, number>>>> = {}
  const globalMultipliers: Partial<Record<ResourceType, number>> = {}

  for (const [researchId, effects] of Object.entries(RESEARCH_STORAGE_EFFECTS)) {
    if (!researched.has(researchId)) continue
    for (const effect of effects) {
      if (effect.type === 'per_building') {
        if (!perBuildingBonuses[effect.key]) perBuildingBonuses[effect.key] = {}
        perBuildingBonuses[effect.key]![effect.resource] =
          (perBuildingBonuses[effect.key]![effect.resource] ?? 0) + effect.bonus
      } else {
        globalMultipliers[effect.resource] =
          (globalMultipliers[effect.resource] ?? 0) + effect.multiplier
      }
    }
  }

  // Application des bonus par bâtiment
  for (const [bKey, bonuses] of Object.entries(perBuildingBonuses)) {
    const count = countByKey[bKey as BuildingKey] ?? 0
    for (const [res, bonus] of Object.entries(bonuses as Partial<Record<ResourceType, number>>)) {
      totals[res as ResourceType] += (bonus ?? 0) * count
    }
  }

  // Application des multiplicateurs globaux
  for (const [res, mult] of Object.entries(globalMultipliers)) {
    totals[res as ResourceType] = Math.round(totals[res as ResourceType] * (1 + (mult ?? 0)))
  }

  return totals
}

/**
 * Calcule la capacité maximale de population du village
 * (hôtel de ville + maisons terminées).
 */
export function computePopulationCapacity(
  placed: PlacedBuilding[],
  now = Date.now(),
): number {
  let total = 0
  for (const b of placed) {
    if (b.constructingUntil && b.constructingUntil > now) continue
    const def = BUILDINGS[b.key]
    if (!def) continue
    total += def.populationSlots
  }
  return total
}

/** Formate un nombre de secondes en chaîne lisible (ex : "1m 30s", "45s"). */
export function formatBuildTime(seconds: number): string {
  if (seconds <= 0) return '0s'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m === 0) return `${s}s`
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}
