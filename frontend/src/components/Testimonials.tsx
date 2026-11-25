import { useEffect, useState } from 'react'
import { api } from '../api'

interface Testimonial {
  id: string
  author: string
  role: string | null
  quote: string
  avatar: string | null
}

export function TestimonialsSection() {
  const [items, setItems] = useState<Testimonial[]>([])

  useEffect(() => {
    api.get<Testimonial[]>('/api/testimonials').then(setItems).catch(() => {})
  }, [])

  if (!items.length) return null

  return (
    <section className="section" style={{ background: 'var(--bg-soft)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
      <div className="container">
        <div className="section-head">
          <div>
            <div className="eyebrow">Preporuke</div>
            <h2>Što kažu klijenti</h2>
          </div>
        </div>
        <div className="testimonial-grid">
          {items.map((t) => (
            <figure className="testimonial" key={t.id}>
              <div className="quote-mark">“</div>
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                {t.avatar ? (
                  <img className="t-avatar" src={t.avatar} alt="" />
                ) : (
                  <div className="t-avatar t-avatar-fallback">{t.author.charAt(0)}</div>
                )}
                <div>
                  <strong>{t.author}</strong>
                  {t.role ? <span className="muted">{t.role}</span> : null}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
