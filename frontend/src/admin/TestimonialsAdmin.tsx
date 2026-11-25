import { useEffect, useState } from 'react'
import { Trash2, Plus } from 'lucide-react'
import { useSite } from '../store'
import { api } from '../api'
import { Loading } from '../components/ui'

interface Testimonial {
  id: string
  author: string
  role: string | null
  quote: string
  avatar: string | null
  sort_order: number
  status: string
}

const empty = { author: '', role: '', quote: '', avatar: '', status: 'published', sort_order: 0 }

export function TestimonialsAdmin() {
  const { t } = useSite()
  const [items, setItems] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Testimonial | null>(null)
  const [form, setForm] = useState<any>(empty)

  const load = () => {
    setLoading(true)
    api
      .get<Testimonial[]>('/api/testimonials/admin/all')
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const startEdit = (t2: Testimonial) => {
    setEditing(t2)
    setForm({ author: t2.author, role: t2.role || '', quote: t2.quote, avatar: t2.avatar || '', status: t2.status, sort_order: t2.sort_order })
  }

  const reset = () => {
    setEditing(null)
    setForm(empty)
  }

  const submit = async () => {
    if (!form.author || !form.quote) return alert('Autor i citat su obavezni.')
    if (editing) await api.put(`/api/testimonials/admin/${editing.id}`, form)
    else await api.post('/api/testimonials/admin', form)
    reset()
    load()
  }

  const remove = async (id: string) => {
    if (!confirm('Obrisati preporuku?')) return
    await api.del(`/api/testimonials/admin/${id}`)
    load()
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <div className="eyebrow">Sadržaj</div>
          <h1>{t('admin.testimonials')}</h1>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: '1.3rem', marginBottom: 16 }}>{editing ? 'Uredi preporuku' : 'Nova preporuka'}</h3>
        <div className="row">
          <div className="field">
            <label>Autor *</label>
            <input className="input" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
          </div>
          <div className="field">
            <label>Uloga / projekt</label>
            <input className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="npr. bend / mladenka" />
          </div>
        </div>
        <div className="field">
          <label>Citat *</label>
          <textarea className="textarea" rows={3} value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} />
        </div>
        <div className="row">
          <div className="field">
            <label>Avatar (URL)</label>
            <input className="input" value={form.avatar} onChange={(e) => setForm({ ...form, avatar: e.target.value })} />
          </div>
          <div className="field">
            <label>Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="published">Objavljeno</option>
              <option value="draft">Skica</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={submit}>
            {editing ? t('common.save') : t('common.publish')}
          </button>
          {editing ? (
            <button className="btn btn-ghost" onClick={reset}>
              {t('common.cancel')}
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((t2) => (
            <div key={t2.id} className="panel" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>{t2.author}</strong>
                {t2.role ? <span className="muted" style={{ marginLeft: 8, fontSize: '0.85rem' }}>{t2.role}</span> : null}
                <div className="muted" style={{ fontSize: '0.9rem', fontStyle: 'italic' }}>„{(t2.quote || '').slice(0, 120)}”</div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => startEdit(t2)}>
                {t('common.edit')}
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => remove(t2.id)}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
