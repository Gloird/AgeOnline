import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Center,
  Collapse,
  Divider,
  Flex,
  Grid,
  Group,
  List,
  Loader,
  Paper,
  PasswordInput,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
  UnstyledButton,
} from '@mantine/core'
import * as api from './api'

const MapViewer = lazy(async () => {
  const module = await import('./MapViewer')
  return { default: module.MapViewer }
})

type ViewMode = 'map' | 'villages' | 'castles'
type LayerMode = 'political' | 'economic' | 'military'

type Domain = {
  id: number
  name: string
  owner_id?: number
  resources?: { wood?: number; stone?: number; gold?: number }
  population?: number
  influence_pts?: number
  faith?: number
  is_castle?: boolean
  tile_x?: number
  tile_y?: number
}

type LogType = 'info' | 'military' | 'economy'
type LogEntry = {
  id: number
  type: LogType
  message: string
  at: string
}

/* ======= Composant Auth ======= */
function Auth({ onAuth }: { onAuth: (token: string) => void }) {
  const [mode, setMode] = useState<'login'|'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      if (mode === 'register') {
        const r = await api.register(username, password)
        if (r.status !== 201) throw new Error(JSON.stringify(r.body))
      }
      const l = await api.login(username, password)
      if (l.status === 200 && l.body?.token) {
        onAuth(l.body.token)
      } else {
        setError('Echec de connexion')
      }
    } catch (e: any) {
      setError(String(e))
    }
  }

  return (
    <Grid gutter="lg" align="center" mih="92vh">
      <Grid.Col span={{ base: 12, md: 5 }}>
        <Paper p="xl" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
          <Text size="xs" fw={700} tt="uppercase" lts="0.12em" c="mint">AgeOnline</Text>
          <Title order={2} mt={4}>{mode === 'login' ? 'Connexion Strategique' : 'Creation de Royaume'}</Title>
          <Text c="dimmed" size="sm" mt={4}>Prenez le controle d'un empire medieval en temps reel.</Text>
          <form onSubmit={submit}>
            <Stack gap="sm" mt="md">
              <TextInput placeholder="Nom du seigneur" value={username} onChange={e => setUsername(e.target.value)} />
              <PasswordInput placeholder="Mot de passe" value={password} onChange={e => setPassword(e.target.value)} />
              <Button type="submit" color="gold" fullWidth>{mode === 'login' ? 'Entrer en jeu' : 'Fonder ma dynastie'}</Button>
            </Stack>
          </form>
          <Button variant="subtle" color="gray" mt="xs" fullWidth onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Passer en inscription' : 'Passer en connexion'}
          </Button>
          {error && <Text c="red" size="sm" mt="sm">{error}</Text>}
        </Paper>
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 7 }}>
        <Paper p="lg" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
          <Title order={3}>Commandement de Haut Niveau</Title>
          <List mt="sm" c="dimmed" spacing="xs">
            <List.Item>Barre de ressources globale en continu</List.Item>
            <List.Item>Carte centrale avec couches tactiques</List.Item>
            <List.Item>Inspecteur contextuel sur selection</List.Item>
            <List.Item>Journal des evenements et alertes</List.Item>
          </List>
        </Paper>
      </Grid.Col>
    </Grid>
  )
}

function Dashboard({ token, onLogout }: { token: string, onLogout: ()=>void }) {
  const [view, setView] = useState<ViewMode>('map')
  const [layer, setLayer] = useState<LayerMode>('political')
  const [playerInfo, setPlayerInfo] = useState<any>(null)
  const [domains, setDomains] = useState<Domain[]>([])
  const [selectedTile, setSelectedTile] = useState<{ x: number; y: number } | null>(null)
  const [selectedDomainId, setSelectedDomainId] = useState<number | null>(null)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [alerts, setAlerts] = useState<string[]>([])
  const [showKpi, setShowKpi] = useState(false)
  const [clock, setClock] = useState(() => new Date())
  const [loading, setLoading] = useState(false)

  function addLog(message: string, type: LogType = 'info') {
    setLogs(prev => [{ id: Date.now(), message, type, at: new Date().toLocaleTimeString() }, ...prev].slice(0, 30))
  }

  async function loadPlayer() {
    const r = await api.request('GET', '/player/me', null, token)
    if (r.status === 200) {
      setPlayerInfo(r.body)
    }
  }

  async function loadDomains() {
    const r = await api.request('GET', '/castles', null, token)
    if (r.status === 200) {
      setDomains(r.body || [])
    }
  }

  useEffect(() => {
    loadPlayer()
    loadDomains()
    addLog('Session de commandement initialisee')
    setAlerts([
      'Nouveau cycle economique en cours',
      'Surveillez les villages proches de 500 habitants',
      'Activez la couche militaire avant capture'
    ])
  }, [token])

  useEffect(() => {
    if (!selectedDomainId && domains.length > 0) {
      setSelectedDomainId(domains[0].id)
    }
  }, [domains, selectedDomainId])

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  async function promoteVillage(villageId: number) {
    setLoading(true)
    const r = await api.request('PUT', `/villages/${villageId}/promote`, null, token)
    if (r.status === 200) {
      addLog(`Village #${villageId} promu en chateau`, 'military')
      loadPlayer()
      loadDomains()
    } else {
      alert(`Erreur: ${r.body?.error}`)
      addLog(`Echec promotion village #${villageId}`, 'info')
    }
    setLoading(false)
  }

  const villages = domains.filter((d) => !d.is_castle)
  const castles = domains.filter((d) => d.is_castle)
  const crownTitle = (playerInfo?.level || 1) >= 5 ? 'Duc' : 'Seigneur'

  const selectedDomain = useMemo(
    () => domains.find((d) => d.id === selectedDomainId) || null,
    [domains, selectedDomainId]
  )

  const totals = useMemo(() => {
    const population = domains.reduce((sum, d) => sum + Number(d.population || 0), 0)
    const gold = domains.reduce((sum, d) => sum + Number(d.resources?.gold || 0), 0)
    const science = Number(playerInfo?.level || 1) * 12 + castles.length * 4
    const energy = domains.length * 20 + Number(playerInfo?.faith || 0)
    const incomePerSec = Math.floor((domains.length * 2) + (Number(playerInfo?.influence || 0) / 30))
    const storageCap = domains.length * 1200

    return { population, gold, science, energy, incomePerSec, storageCap }
  }, [domains, castles.length, playerInfo])

  function statValue(value: unknown, fallback = '-') {
    if (value === null || value === undefined) return fallback
    return String(value)
  }

  function formatLayerLabel(value: LayerMode) {
    if (value === 'political') return 'Politique'
    if (value === 'economic') return 'Economique'
    return 'Militaire'
  }

  function selectTile(tile: { x: number; y: number }) {
    setSelectedTile(tile)
    addLog(`Zone selectionnee (${tile.x}, ${tile.y})`, 'info')
    const domainOnTile = domains.find((d) => d.tile_x === tile.x && d.tile_y === tile.y)
    if (domainOnTile) {
      setSelectedDomainId(domainOnTile.id)
      addLog(`Domaine cible: ${domainOnTile.name}`, 'military')
    }
  }

  function renderDomainCard(domain: Domain, typeLabel: string) {
    const canPromote = !domain.is_castle && Number(domain.population || 0) >= 500

    return (
      <Paper
        key={domain.id}
        p="sm"
        radius="md"
        bg="rgba(22,35,50,0.95)"
        style={{
          border: selectedDomainId === domain.id
            ? '1px solid rgba(223,179,111,0.88)'
            : '1px solid rgba(157,185,215,0.26)',
          boxShadow: selectedDomainId === domain.id ? 'inset 0 0 0 1px rgba(223,179,111,0.33)' : undefined,
          cursor: 'pointer',
          transition: '170ms ease',
        }}
        onClick={() => setSelectedDomainId(domain.id)}
        mb="sm"
      >
        <Group justify="space-between" mb="xs">
          <Text fw={700}>{domain.name}</Text>
          <Badge color={domain.is_castle ? 'gold' : 'mint'} variant="light">{typeLabel}</Badge>
        </Group>
        <SimpleGrid cols={2} spacing="xs">
          <Text size="sm" c="dimmed"><strong>Population:</strong> {statValue(domain.population, '100')}</Text>
          <Text size="sm" c="dimmed"><strong>Coordonnees:</strong> ({statValue(domain.tile_x, '?')}, {statValue(domain.tile_y, '?')})</Text>
          <Text size="sm" c="dimmed"><strong>Influence:</strong> {statValue(domain.influence_pts, '0')}</Text>
          <Text size="sm" c="dimmed"><strong>Foi:</strong> {statValue(domain.faith, '0')}</Text>
        </SimpleGrid>
        {canPromote && (
          <Button
            color="gold"
            mt="xs"
            onClick={(e: React.MouseEvent) => { e.stopPropagation(); promoteVillage(domain.id) }}
            disabled={loading}
          >
            Promouvoir en Chateau
          </Button>
        )}
      </Paper>
    )
  }

  function renderCenterContent() {
    if (view === 'map') {
      return (
        <Paper p="md" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)', minHeight: 720 }}>
          <Group justify="space-between" mb="sm">
            <Title order={3}>Vue Cartographique</Title>
            <Text size="sm" c="dimmed">Couche active: {formatLayerLabel(layer)}</Text>
          </Group>
          <Suspense fallback={<Center mih={200}><Loader color="gold" /></Center>}>
            <MapViewer token={token} playerInfo={playerInfo} onTileSelect={selectTile} layer={layer} />
          </Suspense>
        </Paper>
      )
    }

    if (view === 'villages') {
      return (
        <Paper p="md" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)', minHeight: 720 }}>
          <Group justify="space-between" mb="sm">
            <Title order={3}>Registre des Villages</Title>
            <Text size="sm" c="dimmed">Administration des provinces rurales</Text>
          </Group>
          {villages.length === 0 ? <Text c="dimmed">Aucun village disponible.</Text> : villages.map((v) => renderDomainCard(v, 'Village'))}
        </Paper>
      )
    }

    return (
      <Paper p="md" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)', minHeight: 720 }}>
        <Group justify="space-between" mb="sm">
          <Title order={3}>Registre des Chateaux</Title>
          <Text size="sm" c="dimmed">Bastions principaux et centres de pouvoir</Text>
        </Group>
        {castles.length === 0 ? <Text c="dimmed">Aucun chateau fonde pour le moment.</Text> : castles.map((c) => renderDomainCard(c, 'Chateau'))}
      </Paper>
    )
  }

  const showInspector = Boolean(selectedTile || selectedDomain)

  return (
    <Stack gap="sm">
      {/* ===== Status Header ===== */}
      <Paper p="sm" radius="lg" bg="linear-gradient(180deg, rgba(24,37,52,0.96), rgba(12,19,29,0.95))" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
        <Grid align="center" gutter="sm">
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Text size="xs" fw={700} tt="uppercase" lts="0.12em" c="mint">Grand Strategy HUD</Text>
            <Title order={2} size="h3">{crownTitle} {playerInfo?.username || 'Regent'} - Chambre de Guerre</Title>
            <Text size="sm" c="dimmed">{clock.toLocaleDateString()} - {clock.toLocaleTimeString()}</Text>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 5 }}>
            <SimpleGrid cols={{ base: 2, sm: 5 }} spacing="xs">
              {[
                { label: 'Or', value: totals.gold },
                { label: 'Population', value: totals.population },
                { label: 'Science', value: totals.science },
                { label: 'Energie', value: totals.energy },
                { label: '+ / sec', value: totals.incomePerSec },
              ].map(s => (
                <Paper key={s.label} p="xs" radius="md" bg="rgba(255,255,255,0.03)" style={{ border: '1px solid rgba(157,185,215,0.26)', textAlign: 'center' }}>
                  <Text size="xs" c="dimmed">{s.label}</Text>
                  <Text fw={700} size="lg">{s.value}</Text>
                </Paper>
              ))}
            </SimpleGrid>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 3 }}>
            <Group gap="xs" wrap="wrap">
              <Badge variant="outline" color="gray">Storage {totals.storageCap}</Badge>
              <Badge variant="outline" color="mint">Bonus actifs: {villages.filter(v => Number(v.population || 0) >= 500).length}</Badge>
              <Button variant="default" size="xs" onClick={onLogout}>Deconnexion</Button>
            </Group>
          </Grid.Col>
        </Grid>
      </Paper>

      {/* ===== Barre de commande ===== */}
      <Paper p="xs" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
        <Group gap="md" wrap="wrap">
          <SegmentedControl
            value={view}
            onChange={(v) => setView(v as ViewMode)}
            data={[
              { value: 'map', label: 'Map' },
              { value: 'villages', label: 'Villages' },
              { value: 'castles', label: 'Castles' },
            ]}
            color="gold"
            size="sm"
          />
          <Divider orientation="vertical" />
          <Group gap="xs">
            <Text size="sm" c="dimmed">Layers</Text>
            <SegmentedControl
              value={layer}
              onChange={(v) => setLayer(v as LayerMode)}
              data={[
                { value: 'political', label: 'Politique' },
                { value: 'economic', label: 'Economique' },
                { value: 'military', label: 'Militaire' },
              ]}
              size="xs"
            />
          </Group>
          <Divider orientation="vertical" />
          <Group gap="xs">
            <Text size="sm" c="dimmed">Actions</Text>
            <Button variant="default" size="xs" onClick={() => addLog('Construction lancee', 'economy')}>Construire</Button>
            <Button variant="default" size="xs" onClick={() => addLog('Ordre de mouvement emis', 'military')}>Mouvement</Button>
            <Button variant="default" size="xs" onClick={() => addLog('Ouverture diplomatie', 'info')}>Diplomatie</Button>
          </Group>
        </Group>
      </Paper>

      {/* ===== Playfield ===== */}
      <Grid gutter="sm">
        <Grid.Col span={showInspector ? 9 : 12}>
          {loading && <Box h={4} mb="xs" style={{ borderRadius: 999, background: 'linear-gradient(90deg, transparent, var(--mantine-color-mint-4), transparent)', backgroundSize: '180% 100%', animation: 'sweep 1.1s linear infinite' }} />}
          {renderCenterContent()}
        </Grid.Col>

        {showInspector && (
          <Grid.Col span={3}>
            <Stack gap="sm">
              <Paper p="sm" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
                <Title order={4} mb="xs">Inspecteur Contextuel</Title>
                <Stack gap={4}>
                  <Group justify="space-between"><Text size="sm" c="dimmed">Zone selectionnee</Text><Text size="sm" fw={700}>{selectedTile ? `(${selectedTile.x}, ${selectedTile.y})` : 'Aucune'}</Text></Group>
                  <Group justify="space-between"><Text size="sm" c="dimmed">Vue active</Text><Text size="sm" fw={700}>{view}</Text></Group>
                  <Group justify="space-between"><Text size="sm" c="dimmed">Layer</Text><Text size="sm" fw={700}>{formatLayerLabel(layer)}</Text></Group>
                </Stack>
              </Paper>

              {selectedDomain && (
                <Paper p="sm" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
                  <Title order={4} mb="xs">Province / Unite cible</Title>
                  <Text fw={700} c="gold" mb="xs">{selectedDomain.name}</Text>
                  <Stack gap={4}>
                    <Group justify="space-between"><Text size="sm" c="dimmed">Type</Text><Text size="sm" fw={700}>{selectedDomain.is_castle ? 'Chateau' : 'Village'}</Text></Group>
                    <Group justify="space-between"><Text size="sm" c="dimmed">Population</Text><Text size="sm" fw={700}>{statValue(selectedDomain.population, '100')}</Text></Group>
                    <Group justify="space-between"><Text size="sm" c="dimmed">Position</Text><Text size="sm" fw={700}>({statValue(selectedDomain.tile_x, '?')}, {statValue(selectedDomain.tile_y, '?')})</Text></Group>
                  </Stack>
                </Paper>
              )}
            </Stack>
          </Grid.Col>
        )}
      </Grid>

      {/* ===== Bottom HUD ===== */}
      <Grid gutter="sm">
        <Grid.Col span={{ base: 12, md: 7 }}>
          <Paper p="sm" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
            <Group justify="space-between" mb="xs">
              <Title order={4}>Event Log</Title>
              <Button variant="subtle" size="xs" color="gray" onClick={() => setLogs([])}>Clear</Button>
            </Group>
            {logs.length === 0 && <Text c="dimmed" size="sm">Aucun evenement pour le moment.</Text>}
            <Stack gap={2}>
              {logs.map(entry => (
                <Group key={entry.id} gap="sm" wrap="nowrap">
                  <Text size="xs" c="dimmed" style={{ minWidth: 72 }}>{entry.at}</Text>
                  <Text size="sm" fw={600} c={entry.type === 'military' ? 'gold' : entry.type === 'economy' ? 'mint' : undefined}>{entry.message}</Text>
                </Group>
              ))}
            </Stack>
          </Paper>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 5 }}>
          <Paper p="sm" radius="lg" bg="rgba(16,26,38,0.92)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
            <Group justify="space-between" mb="xs">
              <Title order={4}>Mini-map & Alertes</Title>
              <Badge variant="outline" color="gray">Global</Badge>
            </Group>
            <Paper p="xs" radius="md" mb="xs" bg="rgba(0,0,0,0.2)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
              <Box h={88} style={{ borderRadius: 8, background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 16px), repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 16px), linear-gradient(140deg, rgba(83,200,186,0.22), rgba(223,179,111,0.2))' }} mb="xs" />
              <Text size="sm" c="dimmed">Navigation rapide (placeholder tactical map)</Text>
            </Paper>
            <Stack gap={4}>
              {alerts.map((alert, idx) => (
                <Text key={`${alert}-${idx}`} size="sm" c="dimmed" style={{ padding: '7px 0', borderTop: idx > 0 ? '1px dashed rgba(152,170,188,0.24)' : undefined }}>{alert}</Text>
              ))}
            </Stack>
          </Paper>
        </Grid.Col>
      </Grid>

      {/* ===== KPI Drawer ===== */}
      <Paper p="sm" radius="lg" bg={showKpi ? 'linear-gradient(180deg, rgba(83,200,186,0.1), rgba(22,35,50,0.95))' : 'rgba(16,26,38,0.92)'} style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
        <Group justify="space-between" mb="xs">
          <Title order={4}>Dashboard KPI</Title>
          <Button variant="subtle" size="xs" color="gray" onClick={() => setShowKpi(prev => !prev)}>{showKpi ? 'Reduce' : 'Expand'}</Button>
        </Group>
        <Collapse in={showKpi}>
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
            {[
              { label: 'Villages', value: villages.length },
              { label: 'Chateaux', value: castles.length },
              { label: 'Influence', value: playerInfo?.influence || 0 },
              { label: 'Niveau', value: playerInfo?.level || 1 },
            ].map(k => (
              <Paper key={k.label} p="xs" radius="md" bg="rgba(0,0,0,0.2)" style={{ border: '1px solid rgba(157,185,215,0.26)' }}>
                <Text size="xs" c="dimmed">{k.label}</Text>
                <Text fw={700} size="lg" c="gold">{k.value}</Text>
              </Paper>
            ))}
          </SimpleGrid>
        </Collapse>
      </Paper>
    </Stack>
  )
}

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('age_token'))

  function handleAuth(t: string) {
    localStorage.setItem('age_token', t)
    setToken(t)
  }

  function logout() {
    localStorage.removeItem('age_token')
    setToken(null)
  }

  return (
    <Box maw={1460} w="96vw" mx="auto" my="sm">
      {!token ? <Auth onAuth={handleAuth} /> : <Dashboard token={token} onLogout={logout} />}
    </Box>
  )
}
