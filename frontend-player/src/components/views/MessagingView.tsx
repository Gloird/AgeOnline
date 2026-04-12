import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'

type MessagingViewProps = {
  token: string
}

type Message = {
  id: number
  from: string
  subject: string
  body: string
  at: string
  read: boolean
}

export function MessagingView({ token: _token }: MessagingViewProps) {
  const { t } = useTranslation()
  const [tab, setTab] = useState<'inbox' | 'sent' | 'compose'>('inbox')
  const [messages] = useState<Message[]>([])
  const [composeTo, setComposeTo] = useState('')
  const [composeSubject, setComposeSubject] = useState('')
  const [composeBody, setComposeBody] = useState('')

  function handleSend(e: React.FormEvent) {
    e.preventDefault()
    // Placeholder : envoi de message via API à implémenter
    setComposeTo('')
    setComposeSubject('')
    setComposeBody('')
    setTab('inbox')
  }

  return (
    <div className="view-messaging">
      <aside className="messaging-sidebar">
        <h3>{t('messaging.title')}</h3>
        <nav className="messaging-tabs">
          <button className={tab === 'inbox' ? 'active' : ''} onClick={() => setTab('inbox')}>
            {t('messaging.inbox')}
          </button>
          <button className={tab === 'sent' ? 'active' : ''} onClick={() => setTab('sent')}>
            {t('messaging.sent')}
          </button>
          <button className={tab === 'compose' ? 'active' : ''} onClick={() => setTab('compose')}>
            {t('messaging.compose')}
          </button>
        </nav>
      </aside>

      <div className="messaging-main">
        {tab === 'compose' ? (
          <form className="compose-form" onSubmit={handleSend}>
            <div className="form-field">
              <label>{t('messaging.to')}</label>
              <input value={composeTo} onChange={(e) => setComposeTo(e.target.value)} />
            </div>
            <div className="form-field">
              <label>{t('messaging.subject')}</label>
              <input value={composeSubject} onChange={(e) => setComposeSubject(e.target.value)} />
            </div>
            <div className="form-field">
              <label>{t('messaging.body')}</label>
              <textarea rows={6} value={composeBody} onChange={(e) => setComposeBody(e.target.value)} />
            </div>
            <button type="submit" className="btn-send">{t('messaging.send')}</button>
          </form>
        ) : (
          <div className="message-list">
            {messages.length === 0 ? (
              <p className="empty-text">{t('messaging.no_messages')}</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`message-item ${m.read ? '' : 'unread'}`}>
                  <span className="message-from">{m.from}</span>
                  <span className="message-subject">{m.subject}</span>
                  <span className="message-date">{m.at}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
