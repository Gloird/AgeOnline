import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SimpleGrid, Paper, Text, Title, Loader, Center, Group } from '@mantine/core'
import * as api from '../../api'

interface Stats {
  total_users: number
  total_castles: number
  total_villages: number
  total_units: number
  total_tiles: number
  total_map_tiles?: number
  total_promoted?: number
}

interface Props {
  token: string
}

export function DashboardView({ token }: Props) {
  const { t } = useTranslation()
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      const r = await api.getStats(token)
      if (!cancelled && r.status === 200) {
        const data = r.body
        setStats({
          total_users: data.total_users ?? 0,
          total_villages: data.total_villages ?? 0,
          total_castles: data.total_castles ?? 0,
          total_units: data.total_units ?? 0,
          total_tiles: data.total_map_tiles ?? data.total_tiles ?? 0,
        })
      }
      if (!cancelled) setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [token])

  if (loading) return <Center h={200}><Loader /></Center>

  if (!stats) return <Text c="red">{t('common.error')}</Text>

  const cards: { key: keyof Stats; icon: string; labelKey: string }[] = [
    { key: 'total_users', icon: '👥', labelKey: 'dashboard.total_users' },
    { key: 'total_villages', icon: '🏘️', labelKey: 'dashboard.total_villages' },
    { key: 'total_castles', icon: '🏰', labelKey: 'dashboard.total_castles' },
    { key: 'total_units', icon: '⚔️', labelKey: 'dashboard.total_units' },
    { key: 'total_tiles', icon: '🗺️', labelKey: 'dashboard.total_tiles' },
  ]

  return (
    <div>
      <Title order={2} mb="lg">{t('dashboard.title')}</Title>
      <SimpleGrid cols={{ base: 2, sm: 3, md: 5 }}>
        {cards.map((c) => (
          <Paper key={c.key} shadow="sm" p="md" withBorder>
            <Group gap="xs" mb={4}>
              <Text size="xl">{c.icon}</Text>
              <Text size="xs" c="dimmed" tt="uppercase" fw={600}>{t(c.labelKey)}</Text>
            </Group>
            <Text size="xl" fw={700}>{stats[c.key]}</Text>
          </Paper>
        ))}
      </SimpleGrid>
    </div>
  )
}
