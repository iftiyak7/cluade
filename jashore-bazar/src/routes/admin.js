import { randomInt } from 'node:crypto';
import { overviewView, queueView, reportsView, adsView, usersView, adminSettingsView } from '../views/admin.js';
import { CARD_COLS } from '../search.js';
import { hashPassword, endAllSessions } from '../auth.js';
import { nowSec, DAY, oneLine, cleanText, normalizePhone, formatDate, parseNumber } from '../util.js';
import { DEFAULT_SETTINGS } from '../db.js';

export default async function adminRoutes(app) {
  const { db, view, listings, settings } = app.jb;
  const guard = (roles) => async (req, reply) => { if (!req.c.user) return app.needUser(req, reply); if (!roles.includes(req.c.user.role)) return app.jb.missing(req, reply); };
  const staff = { preHandler: guard(['admin', 'mod']) }, admin = { preHandler: guard(['admin']) };
  const log = (req, action, target) => db.run('INSERT INTO audit(admin_id, action, target, created_at) VALUES(?, ?, ?, ?)', req.c.user.id, action, String(target), nowSec());
  const back = (req, reply, fallback) => { try { const r = new URL(req.headers.referer); if (r.host === req.host && r.pathname.startsWith('/admin')) return reply.redirect(r.pathname + r.search, 303); } catch { /* no referer */ } return reply.redirect(fallback, 303); };
  const rows = (where, params, order = 'l.created_at DESC', n = 100) => db.all(`SELECT ${CARD_COLS}, u.name AS user_name FROM listings l JOIN users u ON u.id = l.user_id WHERE ${where} ORDER BY ${order} LIMIT ?`, ...params, n);
  const open = () => ({ '/admin/queue': db.one("SELECT COUNT(*) AS n FROM listings WHERE status = 'pending'").n, '/admin/reports': db.one("SELECT COUNT(DISTINCT listing_id) AS n FROM reports WHERE status = 'open'").n });

  app.get('/admin', staff, (req, reply) => {
    const now = nowSec(), week = now - 7 * DAY, one = (sql, ...p) => db.one(sql, ...p).n;
    const s = { live: req.c.counts.total, users: one('SELECT COUNT(*) AS n FROM users'), week: one('SELECT COUNT(*) AS n FROM listings WHERE created_at > ?', week), weekUsers: one('SELECT COUNT(*) AS n FROM users WHERE created_at > ?', week), sold: one("SELECT COUNT(*) AS n FROM listings WHERE status = 'sold'"), calls: one('SELECT COALESCE(SUM(calls), 0) AS n FROM listings') };
    const TZ = 6 * 3600, today = Math.floor((now + TZ) / DAY); // days begin at midnight in Dhaka
    const by = Object.fromEntries(db.all('SELECT CAST((created_at + ?) / 86400 AS INTEGER) AS d, COUNT(*) AS n FROM listings WHERE created_at > ? GROUP BY d', TZ, now - 15 * DAY).map((r) => [r.d, r.n]));
    const days = Array.from({ length: 14 }, (_, i) => { const d = today - 13 + i, at = d * DAY - TZ + 3600; return { n: by[d] ?? 0, label: formatDate(at, req.c.lang, { day: 'numeric', month: 'long' }), short: formatDate(at, req.c.lang, { day: 'numeric' }) }; });
    return view(reply, overviewView(req.c, { s, days, open: open() }));
  });
  app.get('/admin/queue', staff, (req, reply) => view(reply, queueView(req.c, { rows: rows("l.status = 'pending'", [], 'l.created_at'), open: open() })));
  app.get('/admin/reports', staff, (req, reply) => {
    const list = rows("l.id IN (SELECT listing_id FROM reports WHERE status = 'open')", []);
    for (const l of list) l.reports = db.all("SELECT * FROM reports WHERE listing_id = ? AND status = 'open' ORDER BY id DESC LIMIT 20", l.id);
    return view(reply, reportsView(req.c, { rows: list, open: open() }));
  });
  app.get('/admin/ads', staff, (req, reply) => {
    const q = oneLine(req.query.q, 60), phone = normalizePhone(q), id = /^\d{1,9}$/.test(q) ? Number(q) : 0;
    const list = !q ? rows('1 = 1', []) : phone ? rows('l.phone = ?1 OR u.phone = ?1', [phone]) : rows("l.id = ? OR l.title LIKE ? ESCAPE '\\'", [id, `%${q.replace(/[\\%_]/g, '\\$&')}%`]);
    return view(reply, adsView(req.c, { rows: list, q, open: open() }));
  });
  const onAd = (path, opts, fn) => app.post(`/admin/ads/:id/${path}`, opts, (req, reply) => { const l = listings.get(Number(req.params.id) || 0); if (!l) return app.jb.missing(req, reply); fn(req, l); log(req, path, `ad ${l.id}`); return back(req, reply, '/admin/ads'); });
  onAd('approve', staff, (req, l) => listings.approve(l));
  onAd('reject', staff, (req, l) => listings.reject(l, oneLine(req.body?.reason, 200)));
  onAd('dismiss', staff, (req, l) => db.run("UPDATE reports SET status = 'closed' WHERE listing_id = ?", l.id));
  onAd('feature', admin, (req, l) => listings.feature(l, Math.min(90, Math.max(0, Math.floor(parseNumber(req.body?.days) || 0)))));

  const users = (q) => { const phone = normalizePhone(q); return db.all(`SELECT u.*, (SELECT COUNT(*) FROM listings l WHERE l.user_id = u.id) AS ads FROM users u ${q ? (phone ? 'WHERE u.phone = ?1 OR u.id IN (SELECT user_id FROM listings WHERE phone = ?1)' : "WHERE u.name LIKE ?1 ESCAPE '\\'") : ''} ORDER BY u.id DESC LIMIT 100`, ...(q ? [phone ?? `%${q.replace(/[\\%_]/g, '\\$&')}%`] : [])); };
  app.get('/admin/users', staff, (req, reply) => { const q = oneLine(req.query.q, 60); return view(reply, usersView(req.c, { rows: users(q), q, open: open() })); });
  const onUser = (path, opts, fn) => app.post(`/admin/users/:id/${path}`, opts, async (req, reply) => {
    const u = db.one('SELECT * FROM users WHERE id = ?', Number(req.params.id) || 0), me = req.c.user;
    if (!u || u.id === me.id || (me.role !== 'admin' && u.role !== 'user')) return app.jb.missing(req, reply);
    const out = await fn(req, u, reply); log(req, path, `user ${u.id}`); return out ?? back(req, reply, '/admin/users');
  });
  onUser('ban', staff, (req, u) => { db.tx(() => { db.run('UPDATE users SET banned = 1 WHERE id = ?', u.id); endAllSessions(db, u.id); db.run("UPDATE listings SET status = CASE status WHEN 'active' THEN 'hidden' ELSE 'rejected' END WHERE user_id = ? AND status IN ('active', 'pending')", u.id); }); });
  onUser('unban', staff, (req, u) => { db.run('UPDATE users SET banned = 0 WHERE id = ?', u.id); db.run("UPDATE listings SET status = 'active' WHERE user_id = ? AND status = 'hidden'", u.id); });
  onUser('verify', staff, (req, u) => { db.run('UPDATE users SET verified = 1 - verified WHERE id = ?', u.id); });
  onUser('role', admin, (req, u) => { if (u.role !== 'admin') db.run('UPDATE users SET role = ? WHERE id = ?', u.role === 'mod' ? 'user' : 'mod', u.id); });
  onUser('password', admin, async (req, u, reply) => {
    const pw = Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('');
    db.run('UPDATE users SET pass = ? WHERE id = ?', await hashPassword(pw), u.id); endAllSessions(db, u.id);
    return view(reply, usersView(req.c, { rows: users(u.phone), q: u.phone, open: open(), temp: { pw, name: u.name } }));
  });

  app.get('/admin/settings', admin, (req, reply) => view(reply, adminSettingsView(req.c, { s: settings.all(), saved: req.query.saved === '1', open: open() })));
  app.post('/admin/settings', admin, (req, reply) => {
    const b = req.body ?? {}, int = (v, lo, hi, d) => { const n = parseNumber(v); return Number.isFinite(n) && n !== null ? Math.min(hi, Math.max(lo, Math.floor(n))) : d; };
    settings.set('moderation', ['off', 'first', 'all'].includes(b.moderation) ? b.moderation : 'off');
    settings.set('max_active', int(b.max_active, 1, 1000, DEFAULT_SETTINGS.max_active)); settings.set('expire_days', int(b.expire_days, 3, 365, DEFAULT_SETTINGS.expire_days));
    settings.set('contact_phone', normalizePhone(b.contact_phone) ?? ''); settings.set('contact_email', oneLine(b.contact_email, 100));
    settings.set('notice_bn', oneLine(b.notice_bn, 200)); settings.set('notice_en', oneLine(b.notice_en, 200)); settings.set('flag_words', cleanText(b.flag_words, 4000));
    log(req, 'settings', ''); return reply.redirect('/admin/settings?saved=1', 303);
  });
}
