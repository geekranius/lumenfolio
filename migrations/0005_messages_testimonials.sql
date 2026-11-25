CREATE TABLE IF NOT EXISTS messages (
  id         TEXT PRIMARY KEY,
  name       TEXT,
  email      TEXT,
  phone      TEXT,
  message    TEXT NOT NULL,
  read       INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS testimonials (
  id         TEXT PRIMARY KEY,
  author     TEXT NOT NULL,
  role       TEXT,
  quote      TEXT NOT NULL,
  avatar     TEXT,
  sort_order INTEGER DEFAULT 0,
  status     TEXT DEFAULT 'published',
  created_at TEXT DEFAULT (datetime('now'))
);
