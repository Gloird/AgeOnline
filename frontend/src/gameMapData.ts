export type ZoneType = 'village' | 'castle'
export type TerrainType = 'plain' | 'forest' | 'river' | 'highland'

export type MapZone = {
  id: string
  name: string
  type: ZoneType
  terrain: TerrainType
  archetype: string
  x: number
  y: number
  tileX: number
  tileY: number
  importance: 1 | 2 | 3
}

export type RegionEllipse = {
  cx: number
  cy: number
  rx: number
  ry: number
  rotation?: number
}

export type Polyline = Array<[number, number]>

export type IslandRegion = {
  id: string
  name: string
  polygon: Polyline
  role: 'heartland' | 'frontier' | 'horizon'
}

export type MapLabel = {
  id: string
  text: string
  x: number
  y: number
  tone?: 'sea' | 'land' | 'accent'
}

export const WORLD_OUTLINE: Polyline = [
  [110, 330], [170, 220], [300, 155], [470, 120], [655, 150], [830, 230], [960, 355],
  [1005, 520], [970, 685], [905, 815], [770, 905], [600, 955], [430, 940], [270, 880],
  [165, 760], [110, 610], [90, 470]
]

export const WORLD_ISLANDS: IslandRegion[] = [
  {
    id: 'crown-isle',
    name: 'Ile de la Couronne',
    role: 'heartland',
    polygon: WORLD_OUTLINE,
  },
  {
    id: 'northwatch',
    name: 'Northwatch',
    role: 'frontier',
    polygon: [
      [-28, 34], [42, -8], [138, 4], [194, 58], [180, 142], [108, 188], [20, 164], [-36, 104],
    ],
  },
  {
    id: 'ember-teeth',
    name: 'Dents d Ember',
    role: 'frontier',
    polygon: [
      [1018, 42], [1112, 20], [1196, 66], [1228, 162], [1186, 246], [1098, 276], [1010, 188],
    ],
  },
  {
    id: 'west-reaches',
    name: 'Confins de l Ouest',
    role: 'horizon',
    polygon: [
      [-126, 470], [-58, 420], [16, 438], [54, 506], [28, 590], [-42, 648], [-122, 618], [-154, 546],
    ],
  },
  {
    id: 'sunken-step',
    name: 'Marche Engloutie',
    role: 'horizon',
    polygon: [
      [956, 958], [1048, 926], [1148, 970], [1198, 1052], [1158, 1134], [1056, 1162], [972, 1114], [924, 1034],
    ],
  },
]

export const WORLD_LABELS: MapLabel[] = [
  { id: 'label-main', text: 'Ile de la Couronne', x: 558, y: 502, tone: 'land' },
  { id: 'label-north', text: 'Northwatch', x: 154, y: 110, tone: 'accent' },
  { id: 'label-east', text: 'Dents d Ember', x: 1006, y: 156, tone: 'accent' },
  { id: 'label-west', text: 'Confins de l Ouest', x: 76, y: 552, tone: 'sea' },
  { id: 'label-south', text: 'Marche Engloutie', x: 986, y: 980, tone: 'sea' },
  { id: 'label-sea', text: 'Mer des Brumes', x: 580, y: 64, tone: 'sea' },
]

export const WORLD_RIVERS: Polyline[] = [
  [[255, 235], [320, 295], [405, 360], [520, 435], [655, 520], [770, 650], [875, 785], [905, 815]],
  [[760, 235], [720, 320], [680, 410], [650, 505], [625, 610], [612, 730], [605, 850], [600, 955]],
  [[380, 760], [435, 700], [500, 635], [570, 565], [640, 500], [730, 440], [835, 395], [960, 355]]
]

export const WORLD_FORESTS: RegionEllipse[] = [
  { cx: 245, cy: 360, rx: 110, ry: 90, rotation: -0.18 },
  { cx: 515, cy: 280, rx: 120, ry: 95, rotation: 0.12 },
  { cx: 770, cy: 470, rx: 120, ry: 95, rotation: 0.18 },
  { cx: 390, cy: 785, rx: 130, ry: 95, rotation: 0.25 }
]

export const WORLD_HIGHLANDS: RegionEllipse[] = [
  { cx: 780, cy: 320, rx: 90, ry: 160, rotation: 0.08 },
  { cx: 635, cy: 715, rx: 120, ry: 100, rotation: -0.12 },
  { cx: 250, cy: 840, rx: 120, ry: 65, rotation: -0.15 }
]

const NAME_A = ['Aster', 'Brine', 'Cael', 'Dorne', 'Elden', 'Farl', 'Galen', 'Helm', 'Ivor', 'Jarn', 'Kel', 'Lorn', 'Myr', 'Nor', 'Oren', 'Pell', 'Quen', 'Raven', 'Syl', 'Tor', 'Ulden', 'Varen']
const NAME_B = ['acre', 'barrow', 'crest', 'dale', 'fall', 'gard', 'haven', 'keep', 'mere', 'mont', 'pass', 'rest', 'rock', 'scar', 'shire', 'stead', 'vale', 'watch', 'wyck']
const ZONE_MIN_X = 95
const ZONE_MAX_X = 1025
const ZONE_MIN_Y = 120
const ZONE_MAX_Y = 970

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function toGridCoord(value: number, min: number, max: number) {
  const ratio = (value - min) / (max - min)
  return clamp(Math.round(ratio * 99), 0, 99)
}

function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 0xffffffff
  }
}

function pointInPolygon(x: number, y: number, polygon: Polyline) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi)
    if (intersect) inside = !inside
  }
  return inside
}

function pointInEllipse(x: number, y: number, ellipse: RegionEllipse) {
  const rotation = ellipse.rotation || 0
  const cos = Math.cos(rotation)
  const sin = Math.sin(rotation)
  const dx = x - ellipse.cx
  const dy = y - ellipse.cy
  const rx = dx * cos + dy * sin
  const ry = -dx * sin + dy * cos
  return (rx * rx) / (ellipse.rx * ellipse.rx) + (ry * ry) / (ellipse.ry * ellipse.ry) <= 1
}

function distanceToSegment(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const abx = bx - ax
  const aby = by - ay
  const t = Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / ((abx * abx + aby * aby) || 1)))
  const px = ax + abx * t
  const py = ay + aby * t
  return Math.hypot(x - px, y - py)
}

function distanceToPolyline(x: number, y: number, polyline: Polyline) {
  let min = Number.POSITIVE_INFINITY
  for (let i = 1; i < polyline.length; i += 1) {
    const [ax, ay] = polyline[i - 1]
    const [bx, by] = polyline[i]
    min = Math.min(min, distanceToSegment(x, y, ax, ay, bx, by))
  }
  return min
}

function classifyTerrain(x: number, y: number): TerrainType {
  if (WORLD_RIVERS.some((river) => distanceToPolyline(x, y, river) < 18)) return 'river'
  if (WORLD_HIGHLANDS.some((area) => pointInEllipse(x, y, area))) return 'highland'
  if (WORLD_FORESTS.some((area) => pointInEllipse(x, y, area))) return 'forest'
  return 'plain'
}

function chooseType(terrain: TerrainType, rand: () => number): ZoneType {
  if (terrain === 'river') return rand() > 0.78 ? 'castle' : 'village'
  if (terrain === 'highland') return rand() > 0.55 ? 'castle' : 'village'
  if (terrain === 'forest') return rand() > 0.93 ? 'castle' : 'village'
  return rand() > 0.9 ? 'castle' : 'village'
}

function chooseImportance(type: ZoneType, terrain: TerrainType, rand: () => number): 1 | 2 | 3 {
  if (type === 'castle') {
    if (terrain === 'highland' || terrain === 'river') return 3
    return rand() > 0.55 ? 3 : 2
  }
  if (terrain === 'river' || terrain === 'forest') return rand() > 0.5 ? 2 : 1
  return 1
}

function chooseArchetype(type: ZoneType, terrain: TerrainType) {
  if (type === 'castle' && terrain === 'highland') return 'citadelle de hauteur'
  if (type === 'castle' && terrain === 'river') return 'fort fluvial'
  if (type === 'village' && terrain === 'forest') return 'village forestier'
  if (type === 'village' && terrain === 'river') return 'bourg de rive'
  if (type === 'village' && terrain === 'highland') return 'hameau de colline'
  return type === 'castle' ? 'bastion regional' : 'bourg de plaine'
}

function makeName(index: number, type: ZoneType, rand: () => number) {
  const a = NAME_A[Math.floor(rand() * NAME_A.length)]
  const b = NAME_B[Math.floor(rand() * NAME_B.length)]
  const suffix = String(index + 1).padStart(4, '0')
  return `${type === 'castle' ? 'Fort' : 'Bourg'} ${a}${b}-${suffix}`
}

function generateZones(target: number) {
  const rand = seededRandom(912841)
  const zones: MapZone[] = []
  let attempts = 0

  while (zones.length < target && attempts < target * 50) {
    attempts += 1
    const x = ZONE_MIN_X + rand() * (ZONE_MAX_X - ZONE_MIN_X)
    const y = ZONE_MIN_Y + rand() * (ZONE_MAX_Y - ZONE_MIN_Y)

    if (!pointInPolygon(x, y, WORLD_OUTLINE)) continue
    if (zones.some((zone) => Math.hypot(zone.x - x, zone.y - y) < 9)) continue

    const terrain = classifyTerrain(x, y)
    const type = chooseType(terrain, rand)
    const importance = chooseImportance(type, terrain, rand)

    zones.push({
      id: `zone-${zones.length + 1}`,
      name: makeName(zones.length, type, rand),
      type,
      terrain,
      archetype: chooseArchetype(type, terrain),
      x: Math.round(x),
      y: Math.round(y),
      tileX: toGridCoord(x, ZONE_MIN_X, ZONE_MAX_X),
      tileY: toGridCoord(y, ZONE_MIN_Y, ZONE_MAX_Y),
      importance,
    })
  }

  return zones
}

export const GAME_ZONES: MapZone[] = generateZones(3000)
