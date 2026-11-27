import { Hono } from 'hono'
import type { Env } from '../types'
import { requireAdmin } from '../lib/auth'
import { json, err, slugify, uuid, nowIso, jsonArr } from '../lib/helpers'
import { mapGallery, mapImage, type GalleryRow, type ImageRow } from '../lib/serialize'
import { deleteObjectPrefix } from '../lib/r2'
import { processGalleryAI } from '../lib/process'
import { galleryText } from '../lib/ai'

const app = new Hono<{ Bindings: Env }>()

const LIST_SQL = `
  SELECT g.*,
    (SELECT COUNT(*) FROM images i WHERE i.gallery_id = g.id) AS image_count,
    (SELECT i.exif FROM images i WHERE i.id = g.cover_image_id) AS cover_exif
  FROM galleries g
  WHERE g.status = 'published'
  ORDER BY COALESCE(g.event_date, g.created_at) DESC, g.sort_order ASC
`

app.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(LIST_SQL).all<GalleryRow>()
  return json(results.map((r) => mapGallery(c.env, r)))
})

app.get('/:slug', async (c) => {
  const slug = c.req.param('slug')
  const gallery = await c.env.DB.prepare(
    `SELECT g.*,
       (SELECT COUNT(*) FROM images i WHERE i.gallery_id = g.id) AS image_count,
       (SELECT i.exif FROM images i WHERE i.id = g.cover_image_id) AS cover_exif
     FROM galleries g WHERE g.slug = ? AND g.status IN ('published', 'unlisted')`,
  )
    .bind(slug)
    .first<GalleryRow>()

  if (!gallery) return json({ error: 'Galerija nije pronađena.' }, 404)

  // Best-effort view counter.
  c.executionCtx.waitUntil(
    c.env.DB.prepare('UPDATE galleries SET views = COALESCE(views, 0) + 1 WHERE id = ?').bind(gallery.id).run(),
  )

  const { results } = await c.env.DB.prepare(
    'SELECT * FROM images WHERE gallery_id = ? ORDER BY sort_order ASC, created_at ASC',
  )
    .bind(gallery.id)
    .all<ImageRow>()

  return json({ gallery: mapGallery(c.env, gallery), images: results.map((r) => mapImage(c.env, r)) })
})

// ---- Admin ----

app.get('/admin/all', requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT g.*, (SELECT COUNT(*) FROM images i WHERE i.gallery_id = g.id) AS image_count
     FROM galleries g ORDER BY COALESCE(g.event_date, g.created_at) DESC`,
  ).all<GalleryRow>()
  return json(results.map((r) => mapGallery(c.env, r)))
})

app.post('/admin', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null)
  if (!body) return err('Invalid body', 400)
  const title = body.title || 'Nova galerija'
  const id = uuid()
  const baseSlug = slugify(body.slug || body.title || body.context || 'galerija')
  let slug = baseSlug
  let n = 1
  while (await c.env.DB.prepare('SELECT id FROM galleries WHERE slug = ?').bind(slug).first()) {
    slug = `${baseSlug}-${n++}`
  }
  await c.env.DB.prepare(
    `INSERT INTO galleries (id, slug, title, description, body, event_date, event_end_date, location, tags, context, show_exif, sort_order, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      slug,
      title,
      body.description ?? null,
      body.body ?? null,
      body.event_date ?? null,
      body.event_end_date ?? null,
      body.location ?? null,
      JSON.stringify(Array.isArray(body.tags) ? body.tags : []),
      body.context ?? null,
      body.show_exif ? 1 : 0,
      body.sort_order ?? 0,
      body.status ?? 'published',
      nowIso(),
    )
    .run()
  const row = await c.env.DB.prepare('SELECT * FROM galleries WHERE id = ?').bind(id).first<GalleryRow>()
  return json(mapGallery(c.env, row!), 201)
})

// Natural-language event context -> title + description + tags (no images).
app.post('/admin/ai-text', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null)
  const context = String(body?.context || '').trim()
  if (!context) return err('Napiši kontekst (bend, datum, pjesme, atmosfera…).', 400)
  const result = await galleryText(c.env.AI, context, body?.title || null)
  return json(result)
})

app.put('/admin/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json().catch(() => null)
  if (!body) return err('Invalid body', 400)
  const existing = await c.env.DB.prepare('SELECT * FROM galleries WHERE id = ?').bind(id).first<GalleryRow>()
  if (!existing) return json({ error: 'Nije pronađeno.' }, 404)

  await c.env.DB.prepare(
    `UPDATE galleries SET title = ?, description = ?, body = ?, context = ?, event_date = ?, event_end_date = ?, location = ?, tags = ?, cover_image_id = ?, show_exif = ?, featured = ?, sort_order = ?, status = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(
      body.title ?? existing.title,
      body.description ?? existing.description,
      body.body ?? existing.body ?? null,
      body.context ?? existing.context ?? null,
      body.event_date ?? existing.event_date,
      body.event_end_date ?? existing.event_end_date,
      body.location ?? existing.location,
      JSON.stringify(Array.isArray(body.tags) ? body.tags : jsonArr(existing.tags)),
      body.cover_image_id ?? existing.cover_image_id ?? null,
      body.show_exif !== undefined ? (body.show_exif ? 1 : 0) : (existing.show_exif ? 1 : 0),
      body.featured !== undefined ? (body.featured ? 1 : 0) : (existing.featured ? 1 : 0),
      body.sort_order ?? existing.sort_order,
      body.status ?? existing.status,
      nowIso(),
      id,
    )
    .run()

  const row = await c.env.DB.prepare('SELECT * FROM galleries WHERE id = ?').bind(id).first<GalleryRow>()
  return json(mapGallery(c.env, row!))
})

app.delete('/admin/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare('DELETE FROM galleries WHERE id = ?').bind(id).run()
  await deleteObjectPrefix(c.env, `galleries/${id}/`)
  return json({ ok: true })
})

// Re-run AI enrichment (caption/tags/description/cover) for a gallery.
app.post('/admin/:id/ai', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const gallery = await c.env.DB.prepare('SELECT id FROM galleries WHERE id = ?').bind(id).first()
  if (!gallery) return json({ error: 'Nije pronađeno.' }, 404)
  c.executionCtx.waitUntil(processGalleryAI(c.env, id))
  return json({ ok: true, queued: true })
})

export default app
