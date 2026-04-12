import React, { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Title, Table, Loader, Center, Group, Button, Badge, NumberInput, TextInput, Text } from '@mantine/core'
import * as api from '../../api'

interface Castle {
  id: number
  name: string
  is_castle: boolean
  owner_id: number | null
  tile_x: number | null
  tile_y: number | null
  population: number
  resources: Record<string, number> | null
}

interface Props {
  token: string
}

export function CastlesAdminView({ token }: Props) {
  const { t } = useTranslation()
  const [castles, setCastles] = useState<Castle[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editForm, setEditForm] = useState({ name: '', population: 0, gold: 0, wood: 0, stone: 0 })

  const loadCastles = useCallback(async () => {
    setLoading(true)
    const r = await api.listCastles(token, page, 50)
    if (r.status === 200 && r.body) {
      setCastles(Array.isArray(r.body) ? r.body : r.body.castles ?? [])
    }
    setLoading(false)
  }, [token, page])

  useEffect(() => { loadCastles() }, [loadCastles])

  function res(c: Castle, key: string): number {
    return c.resources?.[key] ?? 0
  }

  function startEdit(c: Castle) {
    setEditingId(c.id)
    setEditForm({
      name: c.name,
      population: c.population,
      gold: res(c, 'gold'),
      wood: res(c, 'wood'),
      stone: res(c, 'stone'),
    })
  }

  async function saveEdit() {
    if (!editingId) return
    const payload = {
      name: editForm.name,
      population: editForm.population,
      resources: { gold: editForm.gold, wood: editForm.wood, stone: editForm.stone },
    }
    const r = await api.updateCastle(token, editingId, payload)
    if (r.status === 200) {
      setCastles((prev) =>
        prev.map((c) =>
          c.id === editingId
            ? { ...c, name: editForm.name, population: editForm.population, resources: payload.resources }
            : c
        )
      )
      setEditingId(null)
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm(t('castles.confirm_delete'))) return
    const r = await api.deleteCastle(token, id)
    if (r.status === 200) {
      setCastles((prev) => prev.filter((c) => c.id !== id))
    }
  }

  if (loading) return <Center h={200}><Loader /></Center>

  return (
    <div>
      <Title order={2} mb="lg">{t('castles.title')}</Title>
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>ID</Table.Th>
            <Table.Th>{t('castles.name')}</Table.Th>
            <Table.Th>{t('castles.type')}</Table.Th>
            <Table.Th>{t('castles.owner')}</Table.Th>
            <Table.Th>{t('castles.position')}</Table.Th>
            <Table.Th>{t('castles.population')}</Table.Th>
            <Table.Th>{t('castles.resources')}</Table.Th>
            <Table.Th>{t('common.actions')}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {castles.map((c) => {
            const type = c.is_castle ? 'castle' : 'village'
            return (
              <Table.Tr key={c.id}>
                <Table.Td>{c.id}</Table.Td>
                <Table.Td>
                  {editingId === c.id ? (
                    <TextInput
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.currentTarget.value })}
                      size="xs"
                      w={120}
                    />
                  ) : (
                    <Text fw={500} size="sm">{c.name}</Text>
                  )}
                </Table.Td>
                <Table.Td>
                  <Badge color={type === 'castle' ? 'yellow' : 'teal'} variant="light">{type}</Badge>
                </Table.Td>
                <Table.Td>{c.owner_id != null ? `#${c.owner_id}` : '—'}</Table.Td>
                <Table.Td>{c.tile_x != null ? `(${c.tile_x}, ${c.tile_y})` : '—'}</Table.Td>
                <Table.Td>
                  {editingId === c.id ? (
                    <NumberInput
                      value={editForm.population}
                      onChange={(v) => setEditForm({ ...editForm, population: Number(v) || 0 })}
                      min={0}
                      size="xs"
                      w={80}
                    />
                  ) : (
                    c.population
                  )}
                </Table.Td>
                <Table.Td>
                  {editingId === c.id ? (
                    <Group gap={4}>
                      <NumberInput label="💰" value={editForm.gold} onChange={(v) => setEditForm({ ...editForm, gold: Number(v) || 0 })} min={0} size="xs" w={80} />
                      <NumberInput label="🪵" value={editForm.wood} onChange={(v) => setEditForm({ ...editForm, wood: Number(v) || 0 })} min={0} size="xs" w={80} />
                      <NumberInput label="🪨" value={editForm.stone} onChange={(v) => setEditForm({ ...editForm, stone: Number(v) || 0 })} min={0} size="xs" w={80} />
                    </Group>
                  ) : (
                    <Text size="sm">💰{res(c, 'gold')} 🪵{res(c, 'wood')} 🪨{res(c, 'stone')}</Text>
                  )}
                </Table.Td>
                <Table.Td>
                  {editingId === c.id ? (
                    <Group gap={4}>
                      <Button size="xs" onClick={saveEdit}>{t('common.save')}</Button>
                      <Button size="xs" variant="subtle" onClick={() => setEditingId(null)}>{t('common.cancel')}</Button>
                    </Group>
                  ) : (
                    <Group gap={4}>
                      <Button size="xs" variant="light" onClick={() => startEdit(c)}>{t('common.edit')}</Button>
                      <Button size="xs" variant="light" color="red" onClick={() => handleDelete(c.id)}>{t('common.delete')}</Button>
                    </Group>
                  )}
                </Table.Td>
              </Table.Tr>
            )
          })}
        </Table.Tbody>
      </Table>
      <Group justify="center" mt="md">
        <Button variant="default" size="xs" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          ← {t('common.previous')}
        </Button>
        <Badge variant="default">{t('common.page')} {page}</Badge>
        <Button variant="default" size="xs" onClick={() => setPage((p) => p + 1)}>
          {t('common.next')} →
        </Button>
      </Group>
    </div>
  )
}
