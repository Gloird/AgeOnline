import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import * as api from '../../api'

type AuthScreenProps = {
  onAuth: (token: string) => void
}

export function AuthScreen({ onAuth }: AuthScreenProps) {
  const { t, i18n } = useTranslation()
  const [mode, setMode] = useState<'login' | 'register'>('login')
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
        setError(t('auth.login.error'))
      }
    } catch (err: unknown) {
      setError(String(err))
    }
  }

  const toggleLang = () => {
    const next = i18n.language.startsWith('fr') ? 'en' : 'fr'
    i18n.changeLanguage(next)
  }

  return (
    <section className="auth-shell">
      <article className="auth-card">
        <div className="auth-lang">
          <button onClick={toggleLang} className="lang-btn" aria-label="Change language">
            {i18n.language.startsWith('fr') ? '🇬🇧 EN' : '🇫🇷 FR'}
          </button>
        </div>

        <span className="auth-kicker">{t('header.game_title')}</span>
        <h2>{mode === 'login' ? t('auth.login.title') : t('auth.register.title')}</h2>
        <p className="auth-subtitle">{t('auth.login.subtitle')}</p>

        <form onSubmit={submit} className="auth-form">
          <input
            placeholder={t('auth.login.username')}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
          <input
            placeholder={t('auth.login.password')}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          />
          <button className="btn btn-primary" type="submit">
            {mode === 'login' ? t('auth.login.submit') : t('auth.register.submit')}
          </button>
        </form>

        <button className="btn btn-secondary" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? t('auth.login.switch_register') : t('auth.register.switch_login')}
        </button>

        {error && <p className="auth-error">{error}</p>}
      </article>

      <article className="auth-lore">
        <h3>{t('auth.lore.title')}</h3>
        <ul>
          {(t('auth.lore.features', { returnObjects: true }) as string[]).map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      </article>
    </section>
  )
}
