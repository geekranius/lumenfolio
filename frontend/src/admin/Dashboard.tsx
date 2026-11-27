import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Upload, Images, CalendarDays, FileText, Mail, ArrowRight } from 'lucide-react'
import { useSite } from '../store'
import { api } from '../api'
import type { Gallery, Post, EventItem } from '../types'

export function Dashboard() {
  const { site, t, locale } = useSite()
  const [galleries, setGalleries] = useState<Gallery[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [events, setEvents] = useState<EventItem[]>([])
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    api.get<Gallery[]>('/api/galleries/admin/all').then(setGalleries).catch(() => {})
    api.get<Post[]>('/api/posts/admin/all').then(setPosts).catch(() => {})
    api.get<EventItem[]>('/api/events/admin').then(setEvents).catch(() => {})
    api
      .get<{ unread: number }>('/api/contact/admin/unread')
      .then((r) => setUnread(r.unread || 0))
      .catch(() => {})
  }, [])

  const stats = [
    { icon: Images, label: t('admin.galleries'), value: galleries.length, to: '/admin/galleries' },
    { icon: CalendarDays, label: t('admin.events'), value: events.length, to: '/admin/events' },
    { icon: FileText, label: t('admin.posts'), value: posts.length, to: '/admin/posts' },
    { icon: Mail, label: t('admin.messages'), value: unread, to: '/admin/messages' },
  ]

  const recent = galleries.slice(0, 5)

  return (
    <>
      <div className="admin-head">
        <div>
          <div className="eyebrow">{site.name}</div>
          <h1>{t('admin.dashboard')}</h1>
        </div>
        <Link to="/admin/upload" className="btn btn-primary">
          <Upload size={16} /> {t('admin.upload')}
        </Link>
      </div>

      <div className="stat-grid">
        {stats.map((s) => (
          <Link to={s.to} key={s.label} className="stat" style={{ display: 'block' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div className="num">{s.value}</div>
              <s.icon size={18} color="var(--text-faint)" />
            </div>
            <div className="label">{s.label}</div>
          </Link>
        ))}
      </div>

      {unread > 0 ? (
        <Link to="/admin/messages" className="panel" style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20, borderColor: 'color-mix(in srgb, var(--accent) 45%, var(--border))' }}>
          <Mail size={20} color="var(--accent)" />
          <div style={{ flex: 1 }}>
            <strong>{unread}</strong> {unread === 1 ? 'nova nepročitana poruka' : 'nove nepročitane poruke'}
          </div>
          <ArrowRight size={16} />
        </Link>
      ) : null}

      {recent.length > 0 ? (
        <div className="panel" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 20px' }}>
            <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Nedavne galerije</h3>
            <Link to="/admin/galleries" className="link-arrow" style={{ fontSize: '0.85rem' }}>
              Sve <ArrowRight size={14} />
            </Link>
          </div>
          {recent.map((g) => (
            <div key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 20px', borderTop: '1px solid var(--border)' }}>
              {g.cover ? (
                <img src={g.cover} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8, flex: 'none' }} />
              ) : (
                <div style={{ width: 48, height: 48, borderRadius: 8, background: 'var(--surface-2)', flex: 'none' }} />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.title}</div>
                <div className="muted" style={{ fontSize: '0.8rem' }}>
                  {g.image_count} {locale === 'en' ? 'photos' : 'fotografija'}
                  {g.status === 'draft' ? ' · skica' : ''}
                </div>
              </div>
              <Link to={`/admin/galleries/${g.id}`} className="btn btn-ghost btn-sm">
                {t('common.edit')}
              </Link>
            </div>
          ))}
        </div>
      ) : null}

      <div className="panel">
        <h3 style={{ fontSize: '1.4rem', marginBottom: 16 }}>Brzi početak</h3>
        <ol style={{ margin: 0, paddingLeft: 20, color: 'var(--text-dim)', lineHeight: 2 }}>
          <li>
            Na kartici <strong>{t('admin.settings')}</strong> postavi naziv, opis, About, društvene mreže i logo.
          </li>
          <li>
            Otvori <strong>{t('admin.upload')}</strong>, odaberi mapu s fotografijama i opiši događaj — AI sastavi tekst.
          </li>
          <li>
            U <strong>Dizajn</strong> odaberi temu ili opiši AI-ju kakav izgled želiš.
          </li>
          <li>
            Dodaj <strong>{t('admin.testimonials')}</strong> i prati <strong>{t('admin.messages')}</strong> iz kontakt forme.
          </li>
        </ol>
      </div>
    </>
  )
}
