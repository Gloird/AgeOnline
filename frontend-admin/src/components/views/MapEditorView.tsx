import React, { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Title, Loader, Center, Group, Button, Select, NumberInput, Checkbox, Paper, Text, Stack } from '@mantine/core'
import * as api from '../../api'

interface MapTile {
  id: number
  x: number
  y: number
  terrain: string
  altitude: number
  has_river: boolean
  color: string
  owner_id: number | null
  metadata: Record<string, unknown> | null
}

interface Props {
  token: string
}

type EditorTool = 'select' | 'paint' | 'add_village' | 'remove'

const TERRAIN_TYPES = ['grass', 'forest', 'mountain', 'water', 'desert', 'snow', 'swamp']
const GRID_SIZE = 100
const CELL_SIZE = 8

const TERRAIN_COLORS: Record<string, string> = {
  grass: '#4caf50',
  forest: '#2e7d32',
  mountain: '#795548',
  water: '#2196f3',
  desert: '#fdd835',
  snow: '#eceff1',
  swamp: '#6d4c41',
}

export function MapEditorView({ token }: Props) {
  const { t } = useTranslation()
  const [tiles, setTiles] = useState<MapTile[]>([])
  const [loading, setLoading] = useState(true)
  const [tool, setTool] = useState<EditorTool>('select')
  const [paintTerrain, setPaintTerrain] = useState('grass')
  const [selectedTile, setSelectedTile] = useState<MapTile | null>(null)
  const [editing, setEditing] = useState(false)

  const [editForm, setEditForm] = useState({
    terrain: '',
    altitude: 0,
    has_river: false,
  })

  const loadTiles = useCallback(async () => {
    setLoading(true)
    const r = await api.listMapTiles(token, 0, GRID_SIZE, 0, GRID_SIZE)
    if (r.status === 200 && Array.isArray(r.body)) {
      setTiles(r.body)
    }
    setLoading(false)
  }, [token])

  useEffect(() => { loadTiles() }, [loadTiles])

  const tileMap = new Map<string, MapTile>()
  for (const tile of tiles) {
    tileMap.set(`${tile.x},${tile.y}`, tile)
  }

  async function handleCellClick(x: number, y: number) {
    const tile = tileMap.get(`${x},${y}`)
    if (tool === 'select') {
      if (tile) {
        setSelectedTile(tile)
        setEditForm({ terrain: tile.terrain, altitude: tile.altitude, has_river: tile.has_river })
        setEditing(true)
      }
    } else if (tool === 'paint' && tile) {
      const r = await api.updateMapTile(token, tile.id, { terrain: paintTerrain })
      if (r.status === 200) {
        setTiles((prev) => prev.map((t) => (t.id === tile.id ? { ...t, terrain: paintTerrain } : t)))
      }
    }
  }

  async function handleSaveTile() {
    if (!selectedTile) return
    const r = await api.updateMapTile(token, selectedTile.id, editForm)
    if (r.status === 200) {
      setTiles((prev) => prev.map((t) => (t.id === selectedTile.id ? { ...t, ...editForm } : t)))
      setEditing(false)
      setSelectedTile(null)
    }
  }

  const tools: { id: EditorTool; icon: string; labelKey: string }[] = [
    { id: 'select', icon: '🔍', labelKey: 'map_editor.tools.select' },
    { id: 'paint', icon: '🖌️', labelKey: 'map_editor.tools.paint' },
    { id: 'add_village', icon: '🏘️', labelKey: 'map_editor.tools.add_village' },
    { id: 'remove', icon: '🗑️', labelKey: 'map_editor.tools.remove' },
  ]

  if (loading) return <Center h={200}><Loader /></Center>

  return (
    <div>
      <Title order={2} mb="md">{t('map_editor.title')}</Title>

      {/* Barre d'outils */}
      <Group mb="md" gap="xs">
        {tools.map((tl) => (
          <Button
            key={tl.id}
            variant={tool === tl.id ? 'filled' : 'default'}
            size="xs"
            onClick={() => setTool(tl.id)}
          >
            {tl.icon} {t(tl.labelKey)}
          </Button>
        ))}
        {tool === 'paint' && (
          <Select
            value={paintTerrain}
            onChange={(v) => setPaintTerrain(v ?? 'grass')}
            data={TERRAIN_TYPES.map((tt) => ({ value: tt, label: t(`map_editor.terrains.${tt}`) }))}
            w={150}
            size="xs"
          />
        )}
      </Group>

      <Group align="flex-start" gap="md">
        {/* Grille carte */}
        <div style={{ overflow: 'auto', maxHeight: '75vh', border: '1px solid var(--mantine-color-dark-4)', borderRadius: 4 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${GRID_SIZE}, ${CELL_SIZE}px)`,
              gridTemplateRows: `repeat(${GRID_SIZE}, ${CELL_SIZE}px)`,
            }}
          >
            {Array.from({ length: GRID_SIZE }, (_, y) =>
              Array.from({ length: GRID_SIZE }, (_, x) => {
                const tile = tileMap.get(`${x},${y}`)
                const color = tile ? (TERRAIN_COLORS[tile.terrain] || tile.color || '#ccc') : '#111'
                const isOwned = tile?.owner_id != null
                return (
                  <div
                    key={`${x},${y}`}
                    style={{
                      backgroundColor: color,
                      border: isOwned ? '1px solid #ff9800' : (selectedTile?.x === x && selectedTile?.y === y ? '1px solid #fff' : 'none'),
                      cursor: 'pointer',
                      width: CELL_SIZE,
                      height: CELL_SIZE,
                    }}
                    onClick={() => handleCellClick(x, y)}
                    title={tile ? `(${x},${y}) ${tile.terrain} alt:${tile.altitude}` : `(${x},${y})`}
                  />
                )
              })
            )}
          </div>
        </div>

        {/* Panneau d'édition latéral */}
        {editing && selectedTile && (
          <Paper shadow="sm" p="md" withBorder w={280}>
            <Title order={4} mb="sm">{t('map_editor.edit_tile')} ({selectedTile.x}, {selectedTile.y})</Title>
            <Stack gap="sm">
              <Select
                label={t('map_editor.terrain')}
                value={editForm.terrain}
                onChange={(v) => setEditForm({ ...editForm, terrain: v ?? '' })}
                data={TERRAIN_TYPES.map((tt) => ({ value: tt, label: t(`map_editor.terrains.${tt}`) }))}
              />
              <NumberInput
                label={t('map_editor.altitude')}
                value={editForm.altitude}
                onChange={(v) => setEditForm({ ...editForm, altitude: Number(v) || 0 })}
                min={0}
                max={255}
              />
              <Checkbox
                label={t('map_editor.river')}
                checked={editForm.has_river}
                onChange={(e) => setEditForm({ ...editForm, has_river: e.currentTarget.checked })}
              />
              <Text size="sm" c="dimmed">
                {t('map_editor.owner')}: {selectedTile.owner_id ?? t('common.none')}
              </Text>
              <Group>
                <Button size="xs" onClick={handleSaveTile}>{t('common.save')}</Button>
                <Button size="xs" variant="subtle" onClick={() => { setEditing(false); setSelectedTile(null) }}>
                  {t('common.cancel')}
                </Button>
              </Group>
            </Stack>
          </Paper>
        )}
      </Group>
    </div>
  )
}
