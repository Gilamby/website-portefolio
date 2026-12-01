// Database setup. I use SQLite because the whole database is one file,
// so the site is easy to host and to back up.
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const file = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'portfolio.db');
if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });

const db = new Database(file);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    slug        TEXT UNIQUE NOT NULL,
    title       TEXT NOT NULL,
    year        TEXT,
    tag         TEXT,
    kind        TEXT DEFAULT 'work',      -- 'work' or 'school'
    sides       TEXT DEFAULT 'front',     -- comma list: front, back, design
    summary     TEXT,
    role        TEXT,
    result      TEXT,
    tools       TEXT DEFAULT '[]',        -- JSON array
    links       TEXT DEFAULT '[]',        -- JSON array of [label, url]
    image       TEXT,
    featured    INTEGER DEFAULT 0,
    sort_order  INTEGER DEFAULT 100,
    details     TEXT DEFAULT '{}',        -- JSON: the case study (sections, steps, gallery ...)
    updated_at  TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    email       TEXT NOT NULL,
    message     TEXT NOT NULL,
    is_read     INTEGER DEFAULT 0,
    created_at  TEXT DEFAULT (datetime('now'))
  );

  -- Page views per day. No IP address, no cookie, no user agent is saved:
  -- only the day, the page and whether it was a phone or a computer.
  CREATE TABLE IF NOT EXISTS visits (
    day     TEXT NOT NULL,
    page    TEXT NOT NULL,
    device  TEXT NOT NULL,
    count   INTEGER DEFAULT 0,
    PRIMARY KEY (day, page, device)
  );

  CREATE TABLE IF NOT EXISTS cache (
    key         TEXT PRIMARY KEY,
    value       TEXT NOT NULL,
    fetched_at  INTEGER NOT NULL
  );
`);

// Turn a database row into a normal object (parse the JSON columns)
function toProject(row) {
  if (!row) return null;
  return {
    ...row,
    featured: row.featured === 1,
    tools: JSON.parse(row.tools || '[]'),
    links: JSON.parse(row.links || '[]'),
    details: JSON.parse(row.details || '{}'),
    sides: (row.sides || '').split(',').filter(Boolean)
  };
}

module.exports = { db, toProject };
