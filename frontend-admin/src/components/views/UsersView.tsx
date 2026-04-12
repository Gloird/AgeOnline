import React, { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Title, Table, Loader, Center, Group, Button, Select, NumberInput, Badge, ActionIcon } from '@mantine/core'
import * as api from '../../api'

interface User {
  id: number
  username: string
  role: string
  level: number
  influence: number
  faith: number
  inserted_at: string
}

interface Props {
  token: string
}

export function UsersView({ token }: Props) {
  const { t } = useTranslation()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editRole, setEditRole] = useState('')
  const [editLevel, setEditLevel] = useState<number>(1)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    const r = await api.listUsers(token, page, 50)
    if (r.status === 200 && r.body) {
      setUsers(Array.isArray(r.body) ? r.body : r.body.users ?? [])
    }
    setLoading(false)
  }, [token, page])

  useEffect(() => { loadUsers() }, [loadUsers])

  function startEdit(user: User) {
    setEditingId(user.id)
    setEditRole(user.role)
    setEditLevel(user.level)
  }

  async function saveEdit() {
    if (!editingId) return
    const r = await api.updateUser(token, editingId, { role: editRole, level: editLevel })
    if (r.status === 200) {
      setUsers((prev) =>
        prev.map((u) => (u.id === editingId ? { ...u, role: editRole, level: editLevel } : u))
      )
      setEditingId(null)
    }
  }

  if (loading) return <Center h={200}><Loader /></Center>

  return (
    <div>
      <Title order={2} mb="lg">{t('users.title')}</Title>
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>ID</Table.Th>
            <Table.Th>{t('users.username')}</Table.Th>
            <Table.Th>{t('users.role')}</Table.Th>
            <Table.Th>{t('users.level')}</Table.Th>
            <Table.Th>{t('users.influence')}</Table.Th>
            <Table.Th>{t('users.faith')}</Table.Th>
            <Table.Th>{t('common.actions')}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {users.map((user) => (
            <Table.Tr key={user.id}>
              <Table.Td>{user.id}</Table.Td>
              <Table.Td fw={500}>{user.username}</Table.Td>
              <Table.Td>
                {editingId === user.id ? (
                  <Select
                    value={editRole}
                    onChange={(v) => setEditRole(v ?? 'player')}
                    data={[
                      { value: 'player', label: t('users.roles.player') },
                      { value: 'admin', label: t('users.roles.admin') },
                    ]}
                    w={130}
                  />
                ) : (
                  <Badge color={user.role === 'admin' ? 'red' : 'blue'} variant="light">
                    {t(`users.roles.${user.role}`)}
                  </Badge>
                )}
              </Table.Td>
              <Table.Td>
                {editingId === user.id ? (
                  <NumberInput
                    value={editLevel}
                    onChange={(v) => setEditLevel(Number(v) || 1)}
                    min={1}
                    max={100}
                    w={80}
                  />
                ) : (
                  user.level
                )}
              </Table.Td>
              <Table.Td>{user.influence}</Table.Td>
              <Table.Td>{user.faith}</Table.Td>
              <Table.Td>
                {editingId === user.id ? (
                  <Group gap={4}>
                    <Button size="xs" onClick={saveEdit}>{t('common.save')}</Button>
                    <Button size="xs" variant="subtle" onClick={() => setEditingId(null)}>{t('common.cancel')}</Button>
                  </Group>
                ) : (
                  <Button size="xs" variant="light" onClick={() => startEdit(user)}>{t('common.edit')}</Button>
                )}
              </Table.Td>
            </Table.Tr>
          ))}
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
