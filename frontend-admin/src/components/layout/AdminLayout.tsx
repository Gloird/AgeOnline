import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppShell, NavLink, ActionIcon, Group, Title, Text, Stack, Divider } from '@mantine/core'
import { DashboardView } from '../views/DashboardView'
import { MapEditorView } from '../views/MapEditorView'
import { UsersView } from '../views/UsersView'
import { CastlesAdminView } from '../views/CastlesAdminView'
import { GameConfigView } from '../views/GameConfigView'
import { WorkersView } from '../views/WorkersView'

export type AdminView = 'dashboard' | 'map' | 'users' | 'castles' | 'config' | 'workers'

interface Props {
  token: string
  onLogout: () => void
}

const NAV_ITEMS: { view: AdminView; icon: string; labelKey: string }[] = [
  { view: 'dashboard', icon: '📊', labelKey: 'sidebar.dashboard' },
  { view: 'map', icon: '🗺️', labelKey: 'sidebar.map_editor' },
  { view: 'users', icon: '👥', labelKey: 'sidebar.users' },
  { view: 'castles', icon: '🏰', labelKey: 'sidebar.castles' },
  { view: 'config', icon: '⚙️', labelKey: 'sidebar.config' },
  { view: 'workers', icon: '🔧', labelKey: 'sidebar.workers' },
]

export function AdminLayout({ token, onLogout }: Props) {
  const { t, i18n } = useTranslation()
  const [view, setView] = useState<AdminView>('dashboard')

  const toggleLang = () => {
    const next = i18n.language.startsWith('fr') ? 'en' : 'fr'
    i18n.changeLanguage(next)
  }

  function renderView() {
    switch (view) {
      case 'dashboard': return <DashboardView token={token} />
      case 'map': return <MapEditorView token={token} />
      case 'users': return <UsersView token={token} />
      case 'castles': return <CastlesAdminView token={token} />
      case 'config': return <GameConfigView />
      case 'workers': return <WorkersView token={token} />
      default: return <DashboardView token={token} />
    }
  }

  return (
    <AppShell
      navbar={{ width: 220, breakpoint: 'sm' }}
      padding="md"
    >
      <AppShell.Navbar p="xs">
        <AppShell.Section>
          <Group justify="center" py="sm">
            <Title order={4}>Age Online</Title>
            <Text size="xs" c="dimmed" fw={700}>ADMIN</Text>
          </Group>
          <Divider mb="xs" />
        </AppShell.Section>

        <AppShell.Section grow>
          <Stack gap={2}>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.view}
                label={t(item.labelKey)}
                leftSection={<span>{item.icon}</span>}
                active={view === item.view}
                onClick={() => setView(item.view)}
                variant="filled"
              />
            ))}
          </Stack>
        </AppShell.Section>

        <AppShell.Section>
          <Divider my="xs" />
          <Stack gap={4}>
            <NavLink
              label={i18n.language.startsWith('fr') ? 'EN' : 'FR'}
              leftSection={<span>{i18n.language.startsWith('fr') ? '🇬🇧' : '🇫🇷'}</span>}
              onClick={toggleLang}
            />
            <NavLink
              label={t('sidebar.logout')}
              leftSection={<span>🚪</span>}
              onClick={onLogout}
              color="red"
            />
          </Stack>
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        {renderView()}
      </AppShell.Main>
    </AppShell>
  )
}
