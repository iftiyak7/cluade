import { DatabaseSync, backup } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const MIGRATIONS = [`
CREATE TABLE users (
  id INTEGER PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, pass TEXT NOT NULL,
  avatar TEXT, about TEXT NOT NULL DEFAULT '', upazila TEXT, role TEXT NOT NULL DEFAULT 'user',
  verified INTEGER NOT NULL DEFAULT 0, banned INTEGER NOT NULL DEFAULT 0, lang TEXT NOT NULL DEFAULT 'bn',
  demo INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, seen_at INTEGER NOT NULL
) STRICT;
CREATE TABLE sessions (
  id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE listings (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cat TEXT NOT NULL, sub TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, descr TEXT NOT NULL,
  price INTEGER, old_price INTEGER, price_type TEXT NOT NULL, unit TEXT NOT NULL DEFAULT 'total', cond TEXT,
  upazila TEXT NOT NULL, area TEXT NOT NULL DEFAULT '', attrs TEXT NOT NULL DEFAULT '{}',
  phone TEXT, whatsapp INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL, reason TEXT, featured_until INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0, calls INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, bumped_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX listings_live ON listings(status, bumped_at DESC);
CREATE INDEX listings_cat ON listings(status, cat, bumped_at DESC);
CREATE INDEX listings_sub ON listings(status, sub, bumped_at DESC);
CREATE INDEX listings_upa ON listings(status, upazila, bumped_at DESC);
CREATE INDEX listings_user ON listings(user_id, status);
CREATE VIRTUAL TABLE listings_fts USING fts5(doc, tokenize='trigram');
CREATE TABLE photos (
  id TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER REFERENCES listings(id) ON DELETE CASCADE, pos INTEGER NOT NULL DEFAULT 0,
  w INTEGER NOT NULL, h INTEGER NOT NULL, created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX photos_listing ON photos(listing_id, pos);
CREATE TABLE favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, PRIMARY KEY (user_id, listing_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX favorites_listing ON favorites(listing_id);
CREATE TABLE conversations (
  id INTEGER PRIMARY KEY, listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_text TEXT NOT NULL DEFAULT '', last_by INTEGER, last_at INTEGER NOT NULL,
  buyer_unread INTEGER NOT NULL DEFAULT 0, seller_unread INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, UNIQUE (listing_id, buyer_id)
) STRICT;
CREATE INDEX conv_buyer ON conversations(buyer_id, last_at DESC);
CREATE INDEX conv_seller ON conversations(seller_id, last_at DESC);
CREATE TABLE messages (
  id INTEGER PRIMARY KEY, conv_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'text', body TEXT NOT NULL DEFAULT '', amount INTEGER,
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX messages_conv ON messages(conv_id, id);
CREATE TABLE blocks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, PRIMARY KEY (user_id, blocked_id)
) STRICT, WITHOUT ROWID;
CREATE TABLE reports (
  id INTEGER PRIMARY KEY, listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL, UNIQUE (listing_id, user_id)
) STRICT;
CREATE INDEX reports_open ON reports(status, created_at DESC);
CREATE TABLE searches (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query TEXT NOT NULL, label TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE (user_id, query)
) STRICT;
CREATE TABLE notifications (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}', url TEXT NOT NULL, is_read INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX notifications_user ON notifications(user_id, id DESC);
CREATE TABLE push_subs (
  endpoint TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at INTEGER NOT NULL
) STRICT;
CREATE TABLE otps (
  phone TEXT NOT NULL, purpose TEXT NOT NULL, code TEXT NOT NULL, payload TEXT NOT NULL DEFAULT '{}',
  tries INTEGER NOT NULL DEFAULT 0, expires_at INTEGER NOT NULL, PRIMARY KEY (phone, purpose)
) STRICT, WITHOUT ROWID;
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT, WITHOUT ROWID;
CREATE TABLE audit (id INTEGER PRIMARY KEY, admin_id INTEGER, action TEXT NOT NULL, target TEXT NOT NULL, created_at INTEGER NOT NULL) STRICT;
`];

/** Opens the database and returns small helpers around it. Statements are cached by their SQL text. */
export function openDb(dir) {
  const file = dir === ':memory:' ? ':memory:' : join(dir, 'bazar.db');
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  raw.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA cache_size=-32000;');
  const { user_version: v } = raw.prepare('PRAGMA user_version').get();
  for (let i = v; i < MIGRATIONS.length; i++) {
    raw.exec('BEGIN IMMEDIATE');
    try { raw.exec(MIGRATIONS[i]); raw.exec(`PRAGMA user_version=${i + 1}`); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; }
  }
  const cache = new Map();
  const st = (sql) => { let s = cache.get(sql); if (!s) { if (cache.size > 500) cache.clear(); s = raw.prepare(sql); cache.set(sql, s); } return s; };
  let depth = 0;
  return {
    raw,
    one: (sql, ...p) => st(sql).get(...p),
    all: (sql, ...p) => st(sql).all(...p),
    run: (sql, ...p) => st(sql).run(...p),
    tx(fn) {
      if (depth) return fn();
      raw.exec('BEGIN IMMEDIATE'); depth++;
      try { const r = fn(); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; } finally { depth--; }
    },
    backup: (to) => backup(raw, to),
    close: () => raw.close(),
  };
}

export const DEFAULT_SETTINGS = {
  moderation: 'off',        // off | first | all
  max_active: '30',         // live ads per person
  expire_days: '60',
  contact_phone: '',
  contact_email: '',
  notice_bn: '', notice_en: '',
  flag_words: 'ইয়াবা, yaba, ফেনসিডিল, phensedyl, গাঁজা, ganja, পিস্তল, pistol, অস্ত্র, হাতির দাঁত, তক্ষক, tokkhok, জাল টাকা, বিটকয়েন, bitcoin, casino, ক্যাসিনো, 1xbet, betting',
};
export function settingsStore(db) {
  const load = () => ({ ...DEFAULT_SETTINGS, ...Object.fromEntries(db.all('SELECT key, value FROM settings').map((r) => [r.key, r.value])) });
  let cur = load();
  return {
    get: (k) => cur[k],
    all: () => cur,
    set(k, v) { db.run('INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, String(v)); cur = load(); },
  };
}
