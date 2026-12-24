import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import formbody from '@fastify/formbody';
import multipart from '@fastify/multipart';
import fstatic from '@fastify/static';
import compress from '@fastify/compress';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDb, settingsStore } from './db.js';
import { photoStore, photoUrl, MAX_BYTES } from './photos.js';
import { notifier } from './notify.js';
import { listingService } from './listings.js';
import { rateLimiter, readSession, SESSION_DAYS } from './auth.js';
import { counts } from './search.js';
import { toBn, groupBd, sha256, safeNext, nowSec, DAY } from './util.js';
import { errorView } from './views/info.js';
import publicRoutes from './routes/public.js';
import accountRoutes from './routes/account.js';
import sellRoutes from './routes/sell.js';
import chatRoutes from './routes/chat.js';
import adminRoutes from './routes/admin.js';

const PUBLIC = fileURLToPath(new URL('../public', import.meta.url));
const CSP = ["default-src 'self'", "img-src 'self' data: blob:", "style-src 'self'", "script-src 'self'", "connect-src 'self'", "font-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'"].join('; ');

export async function buildApp(config) {
  const app = Fastify({ logger: config.logLevel === 'silent' ? false : { level: config.logLevel, redact: ['req.headers.cookie'] }, trustProxy: ['loopback', 'uniquelocal'], bodyLimit: 256 * 1024, routerOptions: { ignoreTrailingSlash: true } });
  const db = openDb(config.dataDir === ':memory:' ? ':memory:' : config.dataDir);
  const settings = settingsStore(db);
  const photos = photoStore(db, config.photoDir ?? config.dataDir);
  const notify = notifier(db, settings, config, app.log);
  const listings = listingService({ db, settings, photos, notify });
  const limit = rateLimiter();

  const versions = new Map();
  const asset = (p) => { let v = config.production ? versions.get(p) : null; if (!v) { const f = PUBLIC + p; v = existsSync(f) ? sha256(readFileSync(f)).slice(0, 10) : '0'; versions.set(p, v); } return `${p}?v=${v}`; };
  let cached = null, cachedAt = 0;
  const liveCounts = () => { if (!cached || Date.now() - cachedAt > 15_000) { cached = counts(db); cachedAt = Date.now(); } return cached; };

  /** Everything a page needs to render, in the visitor's language. */
  function context(req) {
    const user = readSession(db, req.cookies.sid);
    const lang = req.query?.hl === 'en' || req.query?.hl === 'bn' ? req.query.hl : req.cookies.lang === 'en' ? 'en' : 'bn';
    const li = lang === 'bn' ? 0 : 1, digits = lang === 'bn' ? toBn : String;
    const fullPath = req.raw.url, path = fullPath.split('?')[0].replace(/(.)\/$/, '$1');
    let unread; let cnt;
    return {
      app, db, config, settings, user, lang, li, path, fullPath, asset,
      L: (bn, en) => (li ? en : bn), t: (pair) => pair[li], n: digits, num: (v) => digits(groupBd(v)),
      photo: photoUrl, theme: ['light', 'dark'].includes(req.cookies.theme) ? req.cookies.theme : '',
      get counts() { return (cnt ??= liveCounts()); },
      get unread() { return (unread ??= user ? notify.unread(user.id) : { chat: 0, notes: 0 }); },
      favs: user ? new Set(db.all('SELECT listing_id FROM favorites WHERE user_id = ?', user.id).map((r) => r.listing_id)) : new Set(),
    };
  }

  await app.register(cookie); await app.register(formbody);
  await app.register(multipart, { limits: { fileSize: MAX_BYTES, files: 1, fields: 10 } });
  await app.register(compress, { threshold: 1024, encodings: ['br', 'gzip'] });
  await app.register(fstatic, { root: PUBLIC, wildcard: false, index: false, cacheControl: false, setHeaders: (reply, file) => reply.header('cache-control', /[?&]v=/.test(reply.request.raw.url) || file.includes('/fonts/') ? 'public, max-age=31536000, immutable' : file.endsWith('sw.js') ? 'no-cache' : 'public, max-age=3600') });
  await app.register(fstatic, { root: photos.root, prefix: '/p/', decorateReply: false, index: false, maxAge: '365d', immutable: true });

  app.decorateRequest('c', null);
  const cookieOpts = (days, httpOnly = true) => ({ path: '/', httpOnly, sameSite: 'lax', secure: config.secureCookies, maxAge: days * DAY });
  const isAsset = (u) => /^\/(p|og|js|fonts|icons)\/|^\/[\w-]+\.(css|svg|js|png|ico)(\?|$)/.test(u);

  app.addHook('onRequest', async (req, reply) => {
    reply.header('x-content-type-options', 'nosniff').header('referrer-policy', 'strict-origin-when-cross-origin').header('content-security-policy', CSP).header('permissions-policy', 'camera=(self), geolocation=(), microphone=()');
    if (config.secureCookies) reply.header('strict-transport-security', 'max-age=31536000');
    if (isAsset(req.raw.url)) return;
    // Requests that change something must come from this site.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const site = req.headers['sec-fetch-site'], origin = req.headers.origin; let ok = !site || site === 'same-origin' || site === 'none';
      if (origin) { let host = ''; try { host = new URL(origin).host; } catch { /* "null" */ } ok = ok && (host === req.host || host === new URL(config.siteUrl).host); }
      if (!ok) return reply.code(403).type('text/plain').send('Cross-site request refused');
    }
    req.c = context(req);
    if (req.c.user?.renew) reply.setCookie('sid', req.cookies.sid, cookieOpts(SESSION_DAYS));
    reply.header('cache-control', 'private, no-cache');
  });
  app.addHook('onResponse', async (req) => { if (req.method !== 'GET') cachedAt = 0; });

  const wantsJson = (req) => (req.headers.accept ?? '').includes('application/json');
  app.decorate('jb', {
    db, settings, photos, notify, listings, limit, config, cookieOpts, wantsJson,
    bust: () => { cachedAt = 0; },
    view: (reply, out, code = 200) => reply.code(code).type('text/html; charset=utf-8').send(String(out)),
    fail(req, reply, code, title, text) { if (wantsJson(req)) return reply.code(code).send({ error: title }); return this.view(reply, errorView(req.c, code, title, text), code); },
    missing(req, reply) { const { L } = req.c; return this.fail(req, reply, 404, L('পাতাটি পাওয়া গেল না', 'Page not found'), L('হয়তো বিজ্ঞাপনটি মুছে ফেলা হয়েছে বা ঠিকানাটি ভুল।', 'The ad may have been deleted, or the address is wrong.')); },
    tooFast(req, reply) { const { L } = req.c; return this.fail(req, reply, 429, L('একটু ধীরে', 'Slow down'), L('অল্প সময়ে অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার করুন।', 'Too many tries in a short time. Wait a little and try again.')); },
  });
  /** preHandler for pages that need an account; sends visitors to sign in and back again. */
  app.decorate('needUser', async (req, reply) => {
    if (req.c.user) return;
    let next = req.raw.url;
    if (req.method !== 'GET') { try { const r = new URL(req.headers.referer); next = r.host === req.host ? r.pathname + r.search : '/'; } catch { next = '/'; } }
    const url = `/login?next=${encodeURIComponent(safeNext(next))}`;
    return wantsJson(req) ? reply.code(401).send({ login: url }) : reply.redirect(url, 303);
  });

  app.setNotFoundHandler((req, reply) => { req.c ??= context(req); return app.jb.missing(req, reply); });
  app.setErrorHandler((err, req, reply) => {
    const code = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
    if (code === 500) req.log.error(err);
    req.c ??= context(req); const { L } = req.c;
    return app.jb.fail(req, reply, code, code === 500 ? L('আমাদের দিকে একটা সমস্যা হয়েছে', 'Something broke on our side') : L('অনুরোধটি বোঝা যায়নি', 'We could not read that request'), L('একটু পরে আবার চেষ্টা করুন।', 'Try again in a moment.'));
  });

  for (const r of [publicRoutes, accountRoutes, sellRoutes, chatRoutes, adminRoutes]) await app.register(r);

  /** Hourly housekeeping. */
  async function chores() {
    const now = nowSec();
    db.run('DELETE FROM sessions WHERE expires_at < ?', now); db.run('DELETE FROM otps WHERE expires_at < ?', now);
    await photos.sweep();
    if (now - Number(settings.get('warned_at') ?? 0) >= DAY) { settings.set('warned_at', now); listings.warnExpiring(); }
  }
  let timer;
  app.addHook('onReady', async () => { timer = setInterval(() => chores().catch((e) => app.log.error(e)), 3600_000); timer.unref(); });
  app.addHook('preClose', async () => { clearInterval(timer); notify.close(); });
  app.addHook('onClose', async () => db.close());
  app.jb.chores = chores;
  return app;
}
