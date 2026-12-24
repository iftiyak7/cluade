import { login, startSession, endSession, endAllSessions, hashPassword, checkPassword, createOtp, useOtp, sendSms, SESSION_DAYS } from '../auth.js';
import { loginView, signupView, codeView, forgotView, myAdsView, savedView, searchesView, settingsView, notificationsView } from '../views/account.js';
import { normalizePhone, oneLine, cleanText, safeNext, nowSec, DAY } from '../util.js';
import { CARD_COLS, parseFilter, filterToQuery } from '../search.js';
import { describe } from '../views/search.js';
import { getUpazila } from '../data/places.js';

export default async function accountRoutes(app) {
  const { db, view, limit, photos, config, cookieOpts, notify } = app.jb;
  const sms = !!config.smsUrl, needUser = { preHandler: app.needUser };
  const enter = (reply, userId, next) => reply.setCookie('sid', startSession(db, userId), cookieOpts(SESSION_DAYS)).redirect(safeNext(next), 303);
  const longEnough = (p) => typeof p === 'string' && [...p].length >= 6 && p.length <= 100;
  const short = ['পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে', 'Use at least 6 characters'];
  const addUser = ({ phone, name, pass, lang }, verified) => { const now = nowSec(); return Number(db.run('INSERT INTO users(phone, name, pass, lang, verified, created_at, seen_at) VALUES(?, ?, ?, ?, ?, ?, ?)', phone, name, pass, lang, verified, now, now).lastInsertRowid); };
  const text = (c, code) => c.L(`${c.config.siteName[0]} কোড: ${code}। কাউকে বলবেন না।`, `Your ${c.config.siteName[1]} code is ${code}. Do not share it.`);
  const mayText = (req, phone) => limit(`sms:${phone}`, 3, 3600) && limit(`smsip:${req.ip}`, 30, 3600);

  app.get('/login', (req, reply) => (req.c.user ? reply.redirect(safeNext(req.query.next, '/me'), 303) : view(reply, loginView(req.c, { next: safeNext(req.query.next) }))));
  app.post('/login', async (req, reply) => {
    const { c } = req, b = req.body ?? {}, phone = normalizePhone(b.phone), next = safeNext(b.next);
    if (!limit(`login:${req.ip}`, 40, 600) || !limit(`login:${phone}`, 10, 600)) return app.jb.tooFast(req, reply);
    const u = await login(db, phone, String(b.password ?? ''));
    if (!u) return view(reply, loginView(c, { next, phone: oneLine(b.phone, 20), error: c.L('নম্বর বা পাসওয়ার্ড মেলেনি।', 'That number and password do not match.') }), 401);
    if (u.banned) return view(reply, loginView(c, { next, phone, error: c.L('এই অ্যাকাউন্ট বন্ধ করা হয়েছে।', 'This account has been closed.') }), 403);
    return enter(reply, u.id, next);
  });
  app.post('/logout', (req, reply) => { endSession(db, req.cookies.sid); return reply.clearCookie('sid', { path: '/' }).redirect('/', 303); });

  app.get('/signup', (req, reply) => (req.c.user ? reply.redirect('/me', 303) : view(reply, signupView(req.c, { next: safeNext(req.query.next) }))));
  app.post('/signup', async (req, reply) => {
    const { c } = req, b = req.body ?? {}, next = safeNext(b.next), v = { name: oneLine(b.name, 50), phone: normalizePhone(b.phone) }, errors = {};
    if ([...v.name].length < 2) errors.name = ['আপনার নাম লিখুন', 'Write your name'];
    if (!v.phone) errors.phone = ['১১ সংখ্যার মোবাইল নম্বর দিন, যেমন 01712345678', 'Enter an 11-digit mobile number, like 01712345678'];
    else if (db.one('SELECT 1 AS ok FROM users WHERE phone = ?', v.phone)) errors.phone = ['এই নম্বরে আগেই অ্যাকাউন্ট আছে। সাইন ইন করুন।', 'This number already has an account. Sign in instead.'];
    if (!longEnough(b.password)) errors.password = short;
    if (Object.keys(errors).length) return view(reply, signupView(c, { next, v: { name: v.name, phone: v.phone ?? oneLine(b.phone, 20) }, errors }), 422);
    if (!limit(`signup:${req.ip}`, 20, 3600)) return app.jb.tooFast(req, reply);
    const data = { ...v, pass: await hashPassword(b.password), lang: c.lang };
    if (!sms) return enter(reply, addUser(data, 0), next);
    if (!mayText(req, v.phone)) return app.jb.tooFast(req, reply);
    if (!(await sendSms(config.smsUrl, v.phone, text(c, createOtp(db, v.phone, 'signup', data)), app.log))) return view(reply, signupView(c, { next, v, error: c.L('SMS পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।', 'The SMS could not be sent. Try again shortly.') }), 502);
    return view(reply, codeView(c, { action: '/signup/verify', phone: v.phone, next }));
  });
  app.post('/signup/verify', (req, reply) => {
    const { c } = req, b = req.body ?? {}, phone = normalizePhone(b.phone), next = safeNext(b.next);
    const data = phone && useOtp(db, phone, 'signup', String(b.code ?? '').trim());
    if (!data) return view(reply, codeView(c, { action: '/signup/verify', phone: phone ?? '', next, error: c.L('কোড মেলেনি বা সময় শেষ।', 'That code is wrong or has expired.') }), 422);
    if (db.one('SELECT 1 AS ok FROM users WHERE phone = ?', phone)) return reply.redirect('/login', 303);
    return enter(reply, addUser(data, 1), next);
  });
  app.get('/forgot', (req, reply) => view(reply, forgotView(req.c, { sms })));
  app.post('/forgot', async (req, reply) => {
    const { c } = req, phone = normalizePhone(req.body?.phone); if (!sms) return reply.redirect('/forgot', 303);
    if (!phone) return view(reply, forgotView(c, { sms, error: c.L('সঠিক মোবাইল নম্বর দিন।', 'Enter a valid mobile number.') }), 422);
    if (!mayText(req, phone)) return app.jb.tooFast(req, reply);
    // The page looks the same whether or not the number has an account.
    if (db.one('SELECT 1 AS ok FROM users WHERE phone = ? AND banned = 0', phone)) await sendSms(config.smsUrl, phone, text(c, createOtp(db, phone, 'reset')), app.log);
    return view(reply, codeView(c, { action: '/forgot/reset', phone, reset: true }));
  });
  app.post('/forgot/reset', async (req, reply) => {
    const { c } = req, b = req.body ?? {}, phone = normalizePhone(b.phone), again = (error) => view(reply, codeView(c, { action: '/forgot/reset', phone: phone ?? '', reset: true, error }), 422);
    if (!longEnough(b.password)) return again(c.t(short));
    if (!phone || !useOtp(db, phone, 'reset', String(b.code ?? '').trim())) return again(c.L('কোড মেলেনি বা সময় শেষ।', 'That code is wrong or has expired.'));
    const u = db.one('SELECT id FROM users WHERE phone = ?', phone); if (!u) return again(c.L('কোড মেলেনি বা সময় শেষ।', 'That code is wrong or has expired.'));
    db.run('UPDATE users SET pass = ?, verified = 1 WHERE id = ?', await hashPassword(b.password), u.id); endAllSessions(db, u.id);
    return enter(reply, u.id, '/me');
  });

  app.get('/me', needUser, (req, reply) => {
    const u = req.c.user, ads = db.all(`SELECT ${CARD_COLS}, (SELECT COUNT(*) FROM conversations v WHERE v.listing_id = l.id) AS chats, (SELECT COUNT(*) FROM favorites f WHERE f.listing_id = l.id) AS favs FROM listings l WHERE l.user_id = ? ORDER BY (l.status = 'sold'), l.created_at DESC`, u.id);
    return view(reply, myAdsView(req.c, { ads, justPosted: ads.find((l) => String(l.id) === req.query.posted) }));
  });
  app.get('/me/saved', needUser, (req, reply) => view(reply, savedView(req.c, { ads: db.all(`SELECT ${CARD_COLS} FROM favorites f JOIN listings l ON l.id = f.listing_id WHERE f.user_id = ? AND l.status IN ('active', 'sold') ORDER BY f.created_at DESC LIMIT 200`, req.c.user.id) })));
  app.get('/me/searches', needUser, (req, reply) => view(reply, searchesView(req.c, { rows: db.all('SELECT * FROM searches WHERE user_id = ? ORDER BY id DESC', req.c.user.id) })));
  app.post('/me/searches', needUser, (req, reply) => {
    const f = parseFilter(Object.fromEntries(new URLSearchParams(String(req.body?.query ?? '').slice(0, 500)))); delete f.sort;
    const query = filterToQuery(f).split('?')[1] ?? '', u = req.c.user;
    if (query && db.one('SELECT COUNT(*) AS n FROM searches WHERE user_id = ?', u.id).n < 30) db.run('INSERT OR IGNORE INTO searches(user_id, query, label, created_at) VALUES(?, ?, ?, ?)', u.id, query, describe(req.c, f).slice(0, 120), nowSec());
    return reply.redirect('/me/searches', 303);
  });
  app.post('/me/searches/:id/delete', needUser, (req, reply) => { db.run('DELETE FROM searches WHERE id = ? AND user_id = ?', Number(req.params.id) || 0, req.c.user.id); return reply.redirect('/me/searches', 303); });

  app.get('/me/settings', needUser, (req, reply) => view(reply, settingsView(req.c, { saved: req.query.saved === '1' })));
  app.post('/me/settings', needUser, async (req, reply) => {
    const u = req.c.user, b = {}; let avatar;
    for await (const part of req.parts()) { if (part.type === 'file') { const buf = await part.toBuffer(); if (buf.length) avatar = await photos.avatar(buf); } else b[part.fieldname] = part.value; }
    const name = oneLine(b.name, 50); if ([...name].length < 2) return view(reply, settingsView(req.c, { errors: { name: ['আপনার নাম লিখুন', 'Write your name'] } }), 422);
    db.run('UPDATE users SET name = ?, upazila = ?, about = ?, avatar = COALESCE(?, avatar) WHERE id = ?', name, getUpazila(b.upazila) ? b.upazila : null, cleanText(b.about, 400), avatar ?? null, u.id);
    if (avatar && u.avatar) photos.removeFiles(u.avatar).catch(() => {});
    return reply.redirect('/me/settings?saved=1', 303);
  });
  app.post('/me/password', needUser, async (req, reply) => {
    const u = req.c.user, b = req.body ?? {}; if (!limit(`pw:${u.id}`, 10, 3600)) return app.jb.tooFast(req, reply);
    const wrong = ['এখনকার পাসওয়ার্ড মেলেনি', 'Your current password is not right'];
    if (!(await checkPassword(String(b.current ?? ''), u.pass))) return view(reply, settingsView(req.c, { errors: { current: wrong } }), 422);
    if (!longEnough(b.password)) return view(reply, settingsView(req.c, { errors: { password: short } }), 422);
    db.run('UPDATE users SET pass = ? WHERE id = ?', await hashPassword(b.password), u.id); endAllSessions(db, u.id, req.cookies.sid);
    return reply.redirect('/me/settings?saved=1', 303);
  });
  app.post('/me/delete', needUser, async (req, reply) => {
    const u = req.c.user; if (!limit(`pw:${u.id}`, 10, 3600)) return app.jb.tooFast(req, reply);
    if (!(await checkPassword(String(req.body?.password ?? ''), u.pass))) return view(reply, settingsView(req.c, { errors: { del: ['পাসওয়ার্ড মেলেনি', 'That password is not right'] } }), 422);
    const files = db.all('SELECT id FROM photos WHERE user_id = ?', u.id).map((r) => r.id); if (u.avatar) files.push(u.avatar);
    db.tx(() => { db.run('DELETE FROM listings_fts WHERE rowid IN (SELECT id FROM listings WHERE user_id = ?)', u.id); db.run('DELETE FROM users WHERE id = ?', u.id); });
    await Promise.all(files.map((id) => photos.removeFiles(id)));
    return reply.clearCookie('sid', { path: '/' }).redirect('/', 303);
  });

  app.get('/notifications', needUser, (req, reply) => {
    const u = req.c.user, rows = db.all('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 60', u.id);
    db.run('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', u.id); notify.live(u.id, 'unread', notify.unread(u.id));
    return view(reply, notificationsView(req.c, { rows }));
  });
  app.get('/api/push/key', () => ({ key: notify.publicKey }));
  app.post('/api/push', needUser, (req, reply) => {
    const { endpoint, keys } = req.body ?? {}; let url; try { url = new URL(endpoint); } catch { /* handled below */ }
    if (url?.protocol !== 'https:' || !keys?.p256dh || !keys?.auth || endpoint.length > 1000) return reply.code(422).send({ error: 'bad subscription' });
    // Only the browser makers' push services, so this cannot be pointed at other servers.
    if (!/(^|\.)(googleapis\.com|mozilla\.com|windows\.com|apple\.com)$/.test(url.hostname)) return reply.code(422).send({ error: 'unknown push service' });
    db.run('INSERT INTO push_subs(endpoint, user_id, p256dh, auth, created_at) VALUES(?, ?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth', endpoint, req.c.user.id, String(keys.p256dh), String(keys.auth), nowSec());
    return { ok: true };
  });
  app.post('/u/:id/block', needUser, (req, reply) => {
    const id = Number(req.params.id), u = req.c.user; if (id === u.id || !db.one('SELECT 1 AS ok FROM users WHERE id = ?', id || 0)) return app.jb.missing(req, reply);
    if (!db.run('DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?', u.id, id).changes) db.run('INSERT INTO blocks(user_id, blocked_id, created_at) VALUES(?, ?, ?)', u.id, id, nowSec());
    return reply.redirect(`/u/${id}`, 303);
  });
}
