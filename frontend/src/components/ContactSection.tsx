import { useState } from 'react'
import { Mail, Phone, MapPin, Send, Check } from 'lucide-react'
import { useSite } from '../store'
import { api } from '../api'

export function ContactSection() {
  const { site } = useSite()
  const c = site.contact
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post('/api/contact', { name, email, message })
      setDone(true)
      setName('')
      setEmail('')
      setMessage('')
      setTimeout(() => setDone(false), 5000)
    } catch (err: any) {
      setError(err.message || 'Greška pri slanju.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="section" id="kontakt" style={{ borderTop: '1px solid var(--border)' }}>
      <div className="container">
        <div className="contact-grid">
          <div>
            <div className="eyebrow">Kontakt</div>
            <h2 style={{ fontSize: 'clamp(2rem, 4.4vw, 3.2rem)', marginBottom: 16 }}>Zaposlimo se zajedno</h2>
            <p className="muted" style={{ maxWidth: 440 }}>
              Trebaš fotografa za koncert, događaj, portret ili vjenčanje? Pošalji poruku — javit ću se ubrzo.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 26 }}>
              {c.email ? (
                <a className="contact-line" href={`mailto:${c.email}`}>
                  <Mail size={17} /> {c.email}
                </a>
              ) : null}
              {c.phone ? (
                <a className="contact-line" href={`tel:${c.phone}`}>
                  <Phone size={17} /> {c.phone}
                </a>
              ) : null}
              {c.city ? (
                <span className="contact-line">
                  <MapPin size={17} /> {c.address ? `${c.address}, ` : ''}
                  {c.city}
                </span>
              ) : null}
            </div>
          </div>

          <form className="panel" onSubmit={submit}>
            <div className="row">
              <div className="field">
                <label>Ime</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="field">
                <label>Email</label>
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label>Poruka *</label>
              <textarea className="textarea" rows={5} required value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            {error ? <p style={{ color: '#e06a6a', fontSize: '0.88rem' }}>{error}</p> : null}
            {done ? (
              <p style={{ color: 'var(--accent)', fontSize: '0.9rem', display: 'flex', gap: 6, alignItems: 'center' }}>
                <Check size={15} /> Poruka je poslana, hvala!
              </p>
            ) : null}
            <button className="btn btn-primary" disabled={busy} type="submit" style={{ marginTop: 4 }}>
              <Send size={16} /> {busy ? 'Šaljem…' : 'Pošalji poruku'}
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}
