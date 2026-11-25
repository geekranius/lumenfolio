import { useEffect, useState } from 'react'
import { Trash2, Mail, MailOpen } from 'lucide-react'
import { useSite } from '../store'
import { api } from '../api'
import { Loading, Empty } from '../components/ui'

interface Msg {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  message: string
  read: number
  created_at: string
}

export function Messages() {
  const { t } = useSite()
  const [items, setItems] = useState<Msg[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api
      .get<Msg[]>('/api/contact/admin')
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const toggle = async (m: Msg) => {
    await api.patch(`/api/contact/admin/${m.id}`, { read: m.read ? 0 : 1 })
    load()
  }

  const remove = async (id: string) => {
    if (!confirm('Obrisati poruku?')) return
    await api.del(`/api/contact/admin/${id}`)
    load()
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <div className="eyebrow">Inbox</div>
          <h1>{t('admin.messages')}</h1>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty label="Još nema poruka." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((m) => (
            <div key={m.id} className="panel" style={{ borderColor: m.read ? 'var(--border)' : 'color-mix(in srgb, var(--accent) 45%, var(--border))' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div>
                  <strong>{m.name || 'Anonimno'}</strong>
                  {m.email ? (
                    <a href={`mailto:${m.email}`} className="muted" style={{ marginLeft: 10, fontSize: '0.88rem' }}>
                      {m.email}
                    </a>
                  ) : null}
                  {m.phone ? <span className="muted" style={{ marginLeft: 10, fontSize: '0.88rem' }}>{m.phone}</span> : null}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="muted" style={{ fontSize: '0.8rem' }}>{new Date(m.created_at).toLocaleString('hr-HR')}</span>
                  <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => toggle(m)} title={m.read ? 'Označi kao nepročitano' : 'Označi kao pročitano'}>
                    {m.read ? <MailOpen size={15} /> : <Mail size={15} />}
                  </button>
                  <button className="icon-btn" style={{ width: 32, height: 32, color: '#e06a6a' }} onClick={() => remove(m.id)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <p style={{ margin: '12px 0 0', whiteSpace: 'pre-wrap', color: m.read ? 'var(--text-dim)' : 'var(--text)' }}>{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
