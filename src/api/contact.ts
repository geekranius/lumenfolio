import { Hono } from 'hono'
import type { Env } from '../types'
import { requireAdmin } from '../lib/auth'
import { json, err, uuid, nowIso } from '../lib/helpers'

const app = new Hono<{ Bindings: Env }>()

// Public: submit an inquiry from the contact form.
app.post('/', async (c) => {
  const b = await c.req.json().catch(() => null)
  const message = String(b?.message || '').trim()
  if (!message) return err('Poruka je obavezna.', 400)
  if (message.length > 5000) return err('Poruka je predugačka.', 400)
  const id = uuid()
  await c.env.DB.prepare('INSERT INTO messages (id, name, email, phone, message, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, (b?.name || '').toString().slice(0, 120) || null, (b?.email || '').toString().slice(0, 200) || null, (b?.phone || '').toString().slice(0, 60) || null, message, nowIso())
    .run()
  return json({ ok: true })
})

// Admin: inbox.
app.get('/admin', requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM messages ORDER BY created_at DESC').all()
  return json(results)
})

app.get('/admin/unread', requireAdmin, async (c) => {
  const row = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE read = 0').first<{ n: number }>()
  return json({ unread: row?.n ?? 0 })
})

app.patch('/admin/:id', requireAdmin, async (c) => {
  const b = await c.req.json().catch(() => null)
  await c.env.DB.prepare('UPDATE messages SET read = ? WHERE id = ?').bind(b?.read ? 1 : 0, c.req.param('id')).run()
  return json({ ok: true })
})

app.delete('/admin/:id', requireAdmin, async (c) => {
  await c.env.DB.prepare('DELETE FROM messages WHERE id = ?').bind(c.req.param('id')).run()
  return json({ ok: true })
})

export default app
