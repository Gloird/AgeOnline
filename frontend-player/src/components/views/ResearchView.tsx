import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  RESEARCH_NODES,
  CELL_W,
  CELL_H,
  NODE_W,
  NODE_H,
  CANVAS_PAD,
  type ResearchTree,
  type ResearchNode,
} from '../../researchData'
import { getResearch, unlockResearchNode } from '../../api'
import type { PlayerInfo } from '../../hooks/useGameState'

const TREES: ResearchTree[] = ['military', 'resources', 'diplomacy', 'science']

const TREE_ICONS: Record<ResearchTree, string> = {
  military: '⚔️',
  resources: '⚒️',
  diplomacy: '⚜️',
  science: '🔬',
}

type NodeStatus = 'researched' | 'available' | 'locked'
type ConnStatus = 'full' | 'partial' | 'locked'

type Props = {
  playerInfo: PlayerInfo | null
  token: string
}

type Connection = {
  key: string
  fromX: number
  fromY: number
  toX: number
  toY: number
  status: ConnStatus
}

export function ResearchView({ playerInfo, token }: Props) {
  const { t } = useTranslation()

  const [activeTree, setActiveTree] = useState<ResearchTree>('military')
  const [researched, setResearched] = useState<Set<string>>(new Set<string>())
  const [points, setPoints] = useState<number>(200)
  const [hoveredNode, setHoveredNode] = useState<ResearchNode | null>(null)
  const [loading, setLoading] = useState(true)
  const [unlocking, setUnlocking] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Chargement initial depuis le backend
  useEffect(() => {
    setLoading(true)
    getResearch(token)
      .then(({ status, body }) => {
        if (status === 200 && body) {
          setResearched(new Set<string>(body.researched_nodes as string[]))
          setPoints(body.research_points as number)
        } else {
          setError('load_failed')
        }
      })
      .catch(() => setError('load_failed'))
      .finally(() => setLoading(false))
  }, [token])

  const treeNodes = useMemo(
    () => RESEARCH_NODES.filter((n) => n.tree === activeTree),
    [activeTree],
  )

  const getStatus = useCallback(
    (node: ResearchNode): NodeStatus => {
      if (researched.has(node.id)) return 'researched'
      if (node.prerequisites.every((p) => researched.has(p))) return 'available'
      return 'locked'
    },
    [researched],
  )

  async function handleResearch(node: ResearchNode) {
    if (getStatus(node) !== 'available') return
    if (points < node.cost) return
    if (unlocking) return

    setUnlocking(node.id)
    try {
      const { status, body } = await unlockResearchNode(token, node.id)
      if (status === 200 && body) {
        setResearched(new Set<string>(body.researched_nodes as string[]))
        setPoints(body.research_points as number)
      } else {
        // Aucun crash UI — l'état reste cohérent
        console.warn('unlock_failed', body)
      }
    } finally {
      setUnlocking(null)
    }
  }

  // Dimensions du canvas selon le contenu de l'arbre actif
  const maxCol = useMemo(() => Math.max(...treeNodes.map((n) => n.col)), [treeNodes])
  const maxRow = useMemo(() => Math.max(...treeNodes.map((n) => n.row)), [treeNodes])
  const canvasW = CANVAS_PAD + maxCol * CELL_W + NODE_W + CANVAS_PAD / 2
  const canvasH = CANVAS_PAD + maxRow * CELL_H + NODE_H + CANVAS_PAD / 2

  // Calcul des connexions SVG entre nœuds
  const connections = useMemo<Connection[]>(() => {
    const result: Connection[] = []
    for (const node of treeNodes) {
      for (const preId of node.prerequisites) {
        const pre = RESEARCH_NODES.find((n) => n.id === preId)
        if (!pre) continue
        // Point de départ = centre bas du nœud prérequis
        const fromX = CANVAS_PAD + pre.col * CELL_W + NODE_W / 2
        const fromY = CANVAS_PAD + pre.row * CELL_H + NODE_H
        // Point d'arrivée = centre haut du nœud courant
        const toX = CANVAS_PAD + node.col * CELL_W + NODE_W / 2
        const toY = CANVAS_PAD + node.row * CELL_H
        const status: ConnStatus =
          researched.has(preId) && researched.has(node.id)
            ? 'full'
            : researched.has(preId)
              ? 'partial'
              : 'locked'
        result.push({ key: `${preId}→${node.id}`, fromX, fromY, toX, toY, status })
      }
    }
    return result
  }, [treeNodes, researched])

  if (loading) {
    return (
      <div className="view-research">
        <div className="view-loading">{t('common.loading')}</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="view-research">
        <div className="view-loading">{t('common.error')}</div>
      </div>
    )
  }

  return (
    <div className="view-research">
      {/* Barre de navigation de l'arbre */}
      <div className="research-header">
        <nav className="research-tabs" aria-label={t('research.title')}>
          {TREES.map((tree) => (
            <button
              key={tree}
              className={`research-tab ${activeTree === tree ? 'active' : ''}`}
              onClick={() => setActiveTree(tree)}
              aria-pressed={activeTree === tree}
            >
              <span className="research-tab-icon" aria-hidden="true">
                {TREE_ICONS[tree]}
              </span>
              <span>{t(`research.trees.${tree}`)}</span>
            </button>
          ))}
        </nav>

        <div className="research-points-display" title={t('research.points')}>
          <span className="research-points-icon" aria-hidden="true">⚗️</span>
          <span className="research-points-value">{points}</span>
          <span className="research-points-label">{t('research.points')}</span>
        </div>
      </div>

      {/* Zone de défilement du canvas */}
      <div className="research-canvas-wrapper">
        <div
          className="research-canvas"
          style={{ width: canvasW, height: canvasH }}
        >
          {/* Connexions SVG (sous les nœuds) */}
          <svg
            width={canvasW}
            height={canvasH}
            className="research-svg"
            aria-hidden="true"
          >
            <defs>
              {/* Filtre glow pour les connexions maîtrisées */}
              <filter id="glow-gold">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-mint">
                <feGaussianBlur stdDeviation="1.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {connections.map((conn) => {
              return (
                <path
                  key={conn.key}
                  d={`M ${conn.fromX} ${conn.fromY} C ${conn.fromX} ${conn.fromY + 50} ${conn.toX} ${conn.toY - 50} ${conn.toX} ${conn.toY}`}
                  className={`research-connector ${conn.status}`}
                  filter={
                    conn.status === 'full'
                      ? 'url(#glow-gold)'
                      : conn.status === 'partial'
                        ? 'url(#glow-mint)'
                        : undefined
                  }
                  fill="none"
                />
              )
            })}
          </svg>

          {/* Nœuds de recherche */}
          {treeNodes.map((node) => {
            const status = getStatus(node)
            const left = CANVAS_PAD + node.col * CELL_W
            const top = CANVAS_PAD + node.row * CELL_H
            const isHovered = hoveredNode?.id === node.id
            const isPrereqOf = hoveredNode
              ? hoveredNode.prerequisites.includes(node.id)
              : false
            const isDependent = hoveredNode
              ? node.prerequisites.includes(hoveredNode.id)
              : false

            return (
              <div
                key={node.id}
                className={[
                  'research-node',
                  status,
                  isHovered ? 'hovered' : '',
                  isPrereqOf ? 'prereq-highlight' : '',
                  isDependent ? 'dependent-highlight' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ left, top, width: NODE_W, height: NODE_H }}
                onMouseEnter={() => setHoveredNode(node)}
                onMouseLeave={() => setHoveredNode(null)}
                role={status === 'available' ? 'button' : undefined}
                tabIndex={status === 'available' ? 0 : undefined}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleResearch(node)
                }}
                aria-label={`${t(`research.nodes.${node.id}`)} — ${t(`research.states.${status}`)}`}
              >
                <div className="research-node-icon" aria-hidden="true">
                  {node.icon}
                </div>
                <div className="research-node-name">
                  {t(`research.nodes.${node.id}`)}
                </div>
                <div className="research-node-cost" aria-label={`${t('research.cost')}: ${node.cost}`}>
                  <span aria-hidden="true">⚗️</span>
                  <span>{node.cost}</span>
                </div>

                {status === 'researched' ? (
                  <div className="research-node-badge researched">
                    <span aria-hidden="true">✓</span>
                    {t('research.states.researched')}
                  </div>
                ) : status === 'available' ? (
                  <button
                    className="research-node-btn"
                    onClick={() => handleResearch(node)}
                    disabled={points < node.cost || unlocking === node.id}
                    title={
                      points < node.cost ? t('research.not_enough_points') : undefined
                    }
                  >
                    {unlocking === node.id ? '...' : points < node.cost ? `⚗️ ${node.cost}` : t('research.research_btn')}
                  </button>
                ) : (
                  <div className="research-node-badge locked">
                    <span aria-hidden="true">🔒</span>
                    {t('research.states.locked')}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Barre d'info du nœud survolé */}
      {hoveredNode && (
        <div className="research-info-bar">
          <span className="research-info-icon">{hoveredNode.icon}</span>
          <div className="research-info-body">
            <span className="research-info-name">
              {t(`research.nodes.${hoveredNode.id}`)}
            </span>
            <span className="research-info-desc">
              {t(`research.desc.${hoveredNode.id}`)}
            </span>
          </div>
          {hoveredNode.prerequisites.length > 0 && (
            <div className="research-info-prereqs">
              <span className="research-info-prereqs-label">
                {t('research.prerequisites')}:
              </span>
              {hoveredNode.prerequisites.map((p) => (
                <span key={p} className="research-info-prereq-tag">
                  {t(`research.nodes.${p}`)}
                </span>
              ))}
            </div>
          )}
          <div className="research-info-cost">
            <span>⚗️</span>
            <span>{hoveredNode.cost}</span>
          </div>
        </div>
      )}
    </div>
  )
}
