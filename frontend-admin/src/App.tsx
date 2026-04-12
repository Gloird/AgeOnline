import React, { useState, useEffect, useCallback } from 'react'
import './i18n'
import { useTranslation } from 'react-i18next'
import {
  Center,
  Paper,
  Title,
  Text,
  TextInput,
  PasswordInput,
  Button,
  Stack,
  Alert,
  ActionIcon,
  Group,
} from '@mantine/core'
import * as api from './api'
import { AdminLayout } from './components/layout/AdminLayout'

// Décodage simple du payload JWT (sans vérification de signature)
function parseJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split('.')[1]
    return JSON.parse(atob(base64))
  } catch {
    return null
  }
}

export default function App() {
  const { t, i18n } = useTranslation()
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('age_admin_token'))
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const isAdmin = useCallback(() => {
    if (!token) return false
    const payload = parseJwtPayload(token)
    return payload?.role === 'admin'
  }, [token])

  useEffect(() => {
    if (token && !isAdmin()) {
      setError(t('auth.forbidden'))
      localStorage.removeItem('age_admin_token')
      setToken(null)
    }
  }, [token, isAdmin, t])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const r = await api.login(username, password)
    if (r.status === 200 && r.body?.token) {
      const payload = parseJwtPayload(r.body.token)
      if (payload?.role === 'admin') {
        localStorage.setItem('age_admin_token', r.body.token)
        setToken(r.body.token)
      } else {
        setError(t('auth.forbidden'))
      }
    } else {
      setError(t('auth.error'))
    }
  }

  function handleLogout() {
    localStorage.removeItem('age_admin_token')
    setToken(null)
  }

  const toggleLang = () => {
    const next = i18n.language.startsWith('fr') ? 'en' : 'fr'
    i18n.changeLanguage(next)
  }

  if (!token || !isAdmin()) {
    return (
      <Center h="100vh">
        <Paper shadow="xl" p="xl" radius="md" w={400} withBorder>
          <Group justify="flex-end" mb="md">
            <ActionIcon variant="subtle" onClick={toggleLang} size="lg">
              <span>{i18n.language.startsWith('fr') ? '🇬🇧' : '🇫🇷'}</span>
            </ActionIcon>
          </Group>
          <Title order={2} ta="center" mb="xs">{t('auth.title')}</Title>
          <Text c="dimmed" size="sm" ta="center" mb="lg">{t('auth.subtitle')}</Text>
          <form onSubmit={handleLogin}>
            <Stack>
              <TextInput
                label={t('auth.username')}
                value={username}
                onChange={(e) => setUsername(e.currentTarget.value)}
                autoComplete="username"
                required
              />
              <PasswordInput
                label={t('auth.password')}
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                autoComplete="current-password"
                required
              />
              <Button type="submit" fullWidth>{t('auth.submit')}</Button>
            </Stack>
          </form>
          {error && (
            <Alert color="red" mt="md" variant="light">{error}</Alert>
          )}
        </Paper>
      </Center>
    )
  }

  return <AdminLayout token={token} onLogout={handleLogout} />
}
