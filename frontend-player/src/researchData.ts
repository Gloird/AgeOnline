// Données des arbres de recherche du jeu

export type ResearchTree = 'military' | 'resources' | 'diplomacy' | 'science'

export type ResearchNode = {
  id: string
  tree: ResearchTree
  col: number
  row: number
  icon: string
  cost: number
  prerequisites: string[]
}

// Dimensions de la grille canvas
export const CELL_W = 190
export const CELL_H = 160
export const NODE_W = 148
export const NODE_H = 120
export const CANVAS_PAD = 60

export const RESEARCH_NODES: ResearchNode[] = [
  // ===== MILITAIRE =====
  { id: 'basic_training',  tree: 'military', col: 2, row: 0, icon: '⚔️',  cost: 50,  prerequisites: [] },
  { id: 'archery',         tree: 'military', col: 1, row: 1, icon: '🏹',  cost: 80,  prerequisites: ['basic_training'] },
  { id: 'iron_weapons',    tree: 'military', col: 3, row: 1, icon: '🗡️',  cost: 80,  prerequisites: ['basic_training'] },
  { id: 'siege_workshop',  tree: 'military', col: 5, row: 1, icon: '🔧',  cost: 100, prerequisites: ['basic_training'] },
  { id: 'longbow',         tree: 'military', col: 0, row: 2, icon: '🪃',  cost: 120, prerequisites: ['archery'] },
  { id: 'crossbow',        tree: 'military', col: 2, row: 2, icon: '🎯',  cost: 120, prerequisites: ['archery'] },
  { id: 'cavalry',         tree: 'military', col: 3, row: 2, icon: '🐴',  cost: 150, prerequisites: ['iron_weapons'] },
  { id: 'heavy_armor',     tree: 'military', col: 4, row: 2, icon: '🛡️',  cost: 130, prerequisites: ['iron_weapons'] },
  { id: 'catapults',       tree: 'military', col: 5, row: 2, icon: '💣',  cost: 200, prerequisites: ['siege_workshop'] },
  { id: 'knights',         tree: 'military', col: 3, row: 3, icon: '🏇',  cost: 250, prerequisites: ['cavalry', 'heavy_armor'] },
  { id: 'trebuchets',      tree: 'military', col: 5, row: 3, icon: '🪨',  cost: 350, prerequisites: ['catapults'] },

  // ===== RESSOURCES =====
  { id: 'agriculture',       tree: 'resources', col: 0, row: 0, icon: '🌾', cost: 50,  prerequisites: [] },
  { id: 'woodworking',       tree: 'resources', col: 2, row: 0, icon: '🪵', cost: 50,  prerequisites: [] },
  { id: 'stone_masonry',     tree: 'resources', col: 4, row: 0, icon: '🪨', cost: 50,  prerequisites: [] },
  { id: 'irrigation',        tree: 'resources', col: 0, row: 1, icon: '💧', cost: 90,  prerequisites: ['agriculture'] },
  { id: 'granary_upgrade',   tree: 'resources', col: 1, row: 1, icon: '🏚️', cost: 80,  prerequisites: ['agriculture'] },
  { id: 'advanced_sawmill',  tree: 'resources', col: 2, row: 1, icon: '⚙️', cost: 90,  prerequisites: ['woodworking'] },
  { id: 'charcoal',          tree: 'resources', col: 3, row: 1, icon: '🔥', cost: 80,  prerequisites: ['woodworking'] },
  { id: 'advanced_quarry',   tree: 'resources', col: 4, row: 1, icon: '⛏️', cost: 90,  prerequisites: ['stone_masonry'] },
  { id: 'storage_expansion', tree: 'resources', col: 5, row: 1, icon: '📦', cost: 80,  prerequisites: ['stone_masonry'] },
  { id: 'advanced_farming',  tree: 'resources', col: 0, row: 2, icon: '🚜', cost: 150, prerequisites: ['irrigation'] },
  { id: 'commerce',          tree: 'resources', col: 2, row: 2, icon: '💰', cost: 120, prerequisites: ['granary_upgrade', 'advanced_sawmill'] },
  { id: 'market_network',    tree: 'resources', col: 2, row: 3, icon: '🏪', cost: 200, prerequisites: ['commerce'] },

  // ===== DIPLOMATIE =====
  { id: 'honor_system',     tree: 'diplomacy', col: 0, row: 0, icon: '🎖️', cost: 60,  prerequisites: [] },
  { id: 'noble_house',      tree: 'diplomacy', col: 2, row: 0, icon: '⚜️', cost: 100, prerequisites: [] },
  { id: 'rank_advancement', tree: 'diplomacy', col: 0, row: 1, icon: '👑', cost: 90,  prerequisites: ['honor_system'] },
  { id: 'alliance',         tree: 'diplomacy', col: 1, row: 1, icon: '🤝', cost: 120, prerequisites: ['noble_house'] },
  { id: 'declare_war',      tree: 'diplomacy', col: 3, row: 1, icon: '⚔️', cost: 120, prerequisites: ['noble_house'] },
  { id: 'honor_guard',      tree: 'diplomacy', col: 0, row: 2, icon: '🛡️', cost: 150, prerequisites: ['rank_advancement'] },
  { id: 'embassy',          tree: 'diplomacy', col: 1, row: 2, icon: '🏛️', cost: 180, prerequisites: ['alliance'] },
  { id: 'mercenaries',      tree: 'diplomacy', col: 3, row: 2, icon: '💼', cost: 160, prerequisites: ['declare_war'] },
  { id: 'suzerainty',       tree: 'diplomacy', col: 2, row: 3, icon: '🌟', cost: 300, prerequisites: ['embassy', 'mercenaries'] },

  // ===== SCIENCES =====
  { id: 'cartography',       tree: 'science', col: 0, row: 0, icon: '🗺️', cost: 60,  prerequisites: [] },
  { id: 'engineering',       tree: 'science', col: 2, row: 0, icon: '🔩', cost: 60,  prerequisites: [] },
  { id: 'medicine',          tree: 'science', col: 4, row: 0, icon: '💊', cost: 60,  prerequisites: [] },
  { id: 'navigation',        tree: 'science', col: 0, row: 1, icon: '🧭', cost: 100, prerequisites: ['cartography'] },
  { id: 'castle_design',     tree: 'science', col: 2, row: 1, icon: '🏰', cost: 110, prerequisites: ['engineering'] },
  { id: 'alchemy',           tree: 'science', col: 4, row: 1, icon: '⚗️', cost: 100, prerequisites: ['medicine'] },
  { id: 'exploration',       tree: 'science', col: 0, row: 2, icon: '🔭', cost: 150, prerequisites: ['navigation'] },
  { id: 'siege_defense',     tree: 'science', col: 2, row: 2, icon: '🗼', cost: 160, prerequisites: ['castle_design'] },
  { id: 'plague_resistance', tree: 'science', col: 4, row: 2, icon: '🌿', cost: 140, prerequisites: ['alchemy'] },
]
