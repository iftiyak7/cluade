import { CATEGORIES, getCat } from '../data/catalog.js';
import { search, parseFilter, filterToQuery, suggest, CARD_COLS, PAGE } from '../search.js';
import { homeView } from '../views/home.js';
import { searchView } from '../views/search.js';
import { adView, profileView, REPORT_REASONS } from '../views/ad.js';
import { INFO, offlineView } from '../views/info.js';
import { adUrl } from '../views/cards.js';
import { nowSec, DAY, safeNext, cleanText, esc } from '../util.js';
import { createReadStream } from 'node:fs';

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview/i;

export default async function publicRoutes(app) {
  const { db, view, limit, photos, notify, listings, config } = app.jb;
  const cards = (where, params, n, order = 'l.bumped_at DESC') => db.all(`SELECT ${CARD_COLS} FROM listings l WHERE l.status = 'active' AND l.expires_at > ? AND ${where} ORDER BY ${order} LIMIT ?`, nowSec(), ...params, n);

  app.get('/', (req, reply) => {
    const featured = cards('l.featured_until > unixepoch()', [], 10, 'RANDOM()');
    const latest = cards('l.featured_until <= unixepoch()', [], 20);
    const special = cards("l.cat = 'jashore'", [], 10);
    const rows = ['property', 'vehicles', 'farm'].map((id) => ({ cat: getCat(id), items: cards('l.cat = ?', [id], 10) })).filter((r) => r.items.length >= 4);
    return view(reply, homeView(req.c, { featured, latest, special, rows }));
  });

  app.get('/search', (req, reply) => {
    const f = parseFilter(req.query), pageNo = Math.min(200, Math.max(1, parseInt(req.query.page, 10) || 1));
    const res = search(db, f, pageNo, PAGE);
    const saved = req.c.user && !!db.one('SELECT 1 AS ok FROM searches WHERE user_id = ? AND query = ?', req.c.user.id, filterToQuery(f).split('?')[1] ?? '');
    return view(reply, searchView(req.c, { f, res, pageNo, saved }));
  });
  app.get('/api/suggest', (req, reply) => {
    if (!limit(`sug:${req.ip}`, 240, 60)) return reply.code(429).send([]);
    return suggest(db, String(req.query.q ?? '').slice(0, 60), req.c.lang);
  });

  app.get('/ad/:slug', (req, reply) => {
    const id = parseInt(req.params.slug, 10), l = id > 0 && listings.get(id), u = req.c.user;
    if (!l) return app.jb.missing(req, reply);
    const mine = u?.id === l.user_id, staff = ['admin', 'mod'].includes(u?.role);
    if (!mine && !staff && !['active', 'sold'].includes(l.status)) return app.jb.missing(req, reply);
    if (!mine && !BOT.test(req.headers['user-agent'] ?? '') && limit(`view:${req.ip}:${id}`, 1, 3600)) { db.run('UPDATE listings SET views = views + 1 WHERE id = ?', id); l.views++; }
    const seller = db.one('SELECT id, name, avatar, verified, created_at FROM users WHERE id = ?', l.user_id);
    const sellerAds = db.one("SELECT COUNT(*) AS n FROM listings WHERE user_id = ? AND status = 'active' AND expires_at > ?", l.user_id, nowSec()).n;
    const similar = db.all(`SELECT ${CARD_COLS} FROM listings l WHERE l.status = 'active' AND l.expires_at > ? AND l.sub = ? AND l.kind = ? AND l.id <> ? ORDER BY (l.upazila = ?) DESC, ABS(COALESCE(l.price, 0) - ?), l.bumped_at DESC LIMIT 10`, nowSec(), l.sub, l.kind, l.id, l.upazila, l.price ?? 0);
    return view(reply, adView(req.c, { l, photos: photos.of(id), seller, sellerAds, similar, fav: req.c.favs.has(id), mine }));
  });

  app.post('/api/ad/:id/phone', (req, reply) => {
    if (!limit(`phone:${req.ip}`, 60, 3600)) return app.jb.tooFast(req, reply);
    const l = listings.get(Number(req.params.id));
    if (!l || l.status !== 'active') return reply.code(404).send({ error: 'gone' });
    if (limit(`call:${req.ip}:${l.id}`, 1, DAY)) db.run('UPDATE listings SET calls = calls + 1 WHERE id = ?', l.id);
    return { phone: l.phone, show: req.c.n(l.phone.replace(/^(\d{5})(\d{6})$/, '$1-$2')), wa: l.whatsapp ? `https://wa.me/88${l.phone}?text=${encodeURIComponent(`${req.c.L('আপনার বিজ্ঞাপন দেখে লিখছি:', 'I saw your ad:')} ${l.title}\n${config.siteUrl}/ad/${l.id}`)}` : null };
  });
  app.post('/api/ad/:id/fav', { preHandler: app.needUser }, (req, reply) => {
    const id = Number(req.params.id), u = req.c.user; if (!listings.get(id)) return reply.code(404).send({ error: 'gone' });
    const { changes } = db.run('DELETE FROM favorites WHERE user_id = ? AND listing_id = ?', u.id, id);
    if (!changes) db.run('INSERT INTO favorites(user_id, listing_id, created_at) VALUES(?, ?, ?)', u.id, id, nowSec());
    return { on: !changes };
  });
  app.post('/ad/:id/report', (req, reply) => {
    const l = listings.get(Number(req.params.id)); if (!l) return app.jb.missing(req, reply);
    if (!limit(`report:${req.ip}`, 20, DAY)) return app.jb.tooFast(req, reply);
    const reason = Object.hasOwn(REPORT_REASONS, req.body?.reason) ? req.body.reason : 'other', uid = req.c.user?.id ?? null;
    if (uid ? !db.one('SELECT 1 AS ok FROM reports WHERE listing_id = ? AND user_id = ?', l.id, uid) : limit(`rep1:${req.ip}:${l.id}`, 1, DAY)) db.run('INSERT INTO reports(listing_id, user_id, reason, note, created_at) VALUES(?, ?, ?, ?, ?)', l.id, uid, reason, cleanText(req.body?.note, 500), nowSec());
    // Three signed-in people reporting the same ad takes it off the site until an admin has looked.
    if (l.status === 'active' && db.one("SELECT COUNT(*) AS n FROM reports WHERE listing_id = ? AND status = 'open' AND user_id IS NOT NULL", l.id).n >= 3) db.run("UPDATE listings SET status = 'pending' WHERE id = ?", l.id);
    const message = req.c.L('ধন্যবাদ। আমরা বিজ্ঞাপনটি দেখছি।', 'Thank you. We are looking at this ad.');
    return app.jb.wantsJson(req) ? { message } : reply.redirect(`/ad/${l.id}`, 303);
  });

  app.get('/u/:id', (req, reply) => {
    const u = db.one('SELECT * FROM users WHERE id = ?', Number(req.params.id) || 0); if (!u || u.banned) return app.jb.missing(req, reply);
    const sold = db.one("SELECT COUNT(*) AS n FROM listings WHERE user_id = ? AND status = 'sold'", u.id).n;
    const blocked = req.c.user && !!db.one('SELECT 1 AS ok FROM blocks WHERE user_id = ? AND blocked_id = ?', req.c.user.id, u.id);
    return view(reply, profileView(req.c, { u, ads: cards('l.user_id = ?', [u.id], 100), sold, blocked }));
  });

  for (const [k, v] of Object.entries(INFO)) app.get(`/${k}`, (req, reply) => view(reply, v(req.c)));
  app.get('/offline', (req, reply) => view(reply, offlineView(req.c)));
  app.get('/lang/:lang', (req, reply) => {
    const lang = req.params.lang === 'en' ? 'en' : 'bn'; if (req.c.user) db.run('UPDATE users SET lang = ? WHERE id = ?', lang, req.c.user.id);
    return reply.setCookie('lang', lang, app.jb.cookieOpts(365)).redirect(safeNext(req.query.next), 303);
  });
  app.get('/og/:file', async (req, reply) => {
    const id = req.params.file.replace(/\.jpg$/, ''); if (!db.one('SELECT 1 AS ok FROM photos WHERE id = ? AND listing_id IS NOT NULL', id)) return reply.code(404).send();
    return reply.type('image/jpeg').header('cache-control', 'public, max-age=31536000, immutable').send(createReadStream(await photos.og(id)));
  });

  app.get('/manifest.webmanifest', (req, reply) => { const { L } = req.c; return reply.type('application/manifest+json').send(JSON.stringify({
    id: '/', name: req.c.t(config.siteName), short_name: req.c.t(config.siteName), description: L('যশোরের সব বেচাকেনা এক জায়গায়', 'Buy and sell anything in Jashore'), lang: req.c.lang, start_url: '/?from=app', scope: '/', display: 'standalone', background_color: '#152054', theme_color: '#152054', categories: ['shopping'],
    icons: [['192', 'any'], ['512', 'any'], ['512', 'maskable']].map(([s, purpose]) => ({ src: `/icons/${purpose === 'maskable' ? 'maskable' : 'icon'}-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose })),
    shortcuts: [{ name: L('বিজ্ঞাপন দিন', 'Post an ad'), url: '/post' }, { name: L('মেসেজ', 'Messages'), url: '/chat' }] })); });
  app.get('/robots.txt', (req, reply) => reply.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /me\nDisallow: /chat\nDisallow: /api\nDisallow: /login\nDisallow: /signup\nDisallow: /post\nSitemap: ${config.siteUrl}/sitemap.xml\n`));
  let sitemap = '', sitemapAt = 0; // built at most every ten minutes: with many ads it takes a while
  app.get('/sitemap.xml', (req, reply) => {
    if (sitemapAt > nowSec() - 600) return reply.type('application/xml').send(sitemap);
    const urls = ['/', '/search', '/about', '/safety', '/rules', ...CATEGORIES.flatMap((k) => [`/search?cat=${k.id}`, ...k.subs.map((s) => `/search?sub=${s.id}`)])].map((u) => `<url><loc>${esc(config.siteUrl + u)}</loc></url>`);
    for (const l of db.all("SELECT id, title, updated_at FROM listings WHERE status = 'active' AND expires_at > ? ORDER BY id DESC LIMIT 45000", nowSec())) urls.push(`<url><loc>${esc(config.siteUrl + encodeURI(adUrl(l)))}</loc><lastmod>${new Date(l.updated_at * 1000).toISOString()}</lastmod></url>`);
    sitemapAt = nowSec();
    return reply.type('application/xml').send(sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  });
  app.get('/healthz', () => ({ ok: true, ads: db.one('SELECT COUNT(*) AS n FROM listings').n }));

  /* Live updates */
  app.get('/api/live', { preHandler: app.needUser }, (req, reply) => {
    reply.hijack();
    const res = reply.raw; res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no', connection: 'keep-alive' });
    res.write(`retry: 5000\nevent: unread\ndata: ${JSON.stringify(notify.unread(req.c.user.id))}\n\n`);
    const off = notify.subscribe(req.c.user.id, res); req.raw.on('close', off);
  });
}
