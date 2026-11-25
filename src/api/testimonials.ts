import { Hono } from 'hono'
import type { Env } from '../types'
import { requireAdmin } from '../lib/auth'
import { json, err, uuid, nowIso } from '../lib/helpers'

const app = new Hono<{ Bindings: Env }>()

interface TestimonialRow {
  id: string
  author: string
  role: string | null
  quote: string
  avatar: string | null
  sort_order: number
  status: string
  created_at: string
}

app.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM testimonials WHERE status = 'published' ORDER BY sort_order ASC, created_at DESC",
  ).all<TestimonialRow>()
  return json(results)
})

// ---- Admin ----
app.get('/admin/all', requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM testimonials ORDER BY sort_order ASC, created_at DESC').all<TestimonialRow>()
  return json(results)
})

app.post('/admin', requireAdmin, async (c) => {
  const b = await c.req.json().catch(() => null)
  if (!b?.author || !b?.quote) return err('Autor i citat su obavezni.', 400)
  const id = uuid()
  await c.env.DB.prepare('INSERT INTO testimonials (id, author, role, quote, avatar, sort_order, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, b.author, b.role ?? null, b.quote, b.avatar ?? null, b.sort_order ?? 0, b.status ?? 'published', nowIso())
    .run()
  return json({ id }, 201)
})

app.put('/admin/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const b = await c.req.json().catch(() => null)
  const ex = await c.env.DB.prepare('SELECT * FROM testimonials WHERE id = ?').bind(id).first<TestimonialRow>()
  if (!ex) return json({ error: 'Nije pronađeno.' }, 404)
  await c.env.DB.prepare('UPDATE testimonials SET author=?, role=?, quote=?, avatar=?, sort_order=?, status=? WHERE id=?')
    .bind(b.author ?? ex.author, b.role ?? ex.role, b.quote ?? ex.quote, b.avatar ?? ex.avatar, b.sort_order ?? ex.sort_order, b.status ?? ex.status, id)
    .run()
  return json({ ok: true })
})

app.delete('/admin/:id', requireAdmin, async (c) => {
  await c.env.DB.prepare('DELETE FROM testimonials WHERE id = ?').bind(c.req.param('id')).run()
  return json({ ok: true })
})

export default app
