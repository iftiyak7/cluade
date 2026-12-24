import { getSub, getCat } from '../data/catalog.js';
import { readForm } from '../listings.js';
import { pickCategoryView, postFormView } from '../views/post.js';
import { DAY, oneLine } from '../util.js';
import { photoUrl } from '../photos.js';

export default async function sellRoutes(app) {
  const { db, view, limit, photos, listings, settings } = app.jb, needUser = { preHandler: app.needUser };
  const shown = (b, r) => ({ ...r.values, rawPrice: oneLine(b.price, 20), rawPhone: oneLine(b.phone, 20) });
  const mineOr404 = (req) => { const l = listings.get(Number(req.params.id) || 0); return l && l.user_id === req.c.user.id ? l : null; };
  const uploaded = (ids, userId) => ids.map((id) => db.one('SELECT * FROM photos WHERE id = ? AND user_id = ?', id, userId)).filter(Boolean);
  const full = (u) => u.role === 'user' && listings.liveCount(u.id) >= Number(settings.get('max_active'));

  app.get('/post', needUser, (req, reply) => view(reply, pickCategoryView(req.c, getCat(req.query.cat)?.id)));
  app.get('/post/:sub', needUser, (req, reply) => { const sub = getSub(req.params.sub); return sub ? view(reply, postFormView(req.c, { sub })) : reply.redirect('/post', 303); });
  app.post('/post/:sub', needUser, (req, reply) => {
    const { c } = req, u = c.user, sub = getSub(req.params.sub); if (!sub) return app.jb.missing(req, reply);
    const b = req.body ?? {}, r = readForm(b, sub);
    if (Object.keys(r.errors).length) return view(reply, postFormView(c, { sub, v: shown(b, r), errors: r.errors, photos: uploaded(r.values.photos, u.id) }), 422);
    if (full(u)) return app.jb.fail(req, reply, 403, c.L('আপনার চালু বিজ্ঞাপনের সীমা পূর্ণ', 'You have reached the ad limit'), c.L(`একসঙ্গে ${c.n(settings.get('max_active'))}টি বিজ্ঞাপন চালু রাখা যায়। পুরোনো একটা বন্ধ করে আবার চেষ্টা করুন।`, `You can keep ${settings.get('max_active')} ads live at once. Close an old one and try again.`));
    if (u.role === 'user' && !limit(`post:${u.id}`, 20, DAY)) return app.jb.tooFast(req, reply);
    const l = listings.create(u, r.values);
    if (!u.upazila) db.run('UPDATE users SET upazila = ? WHERE id = ?', l.upazila, u.id);
    return reply.redirect(`/me?posted=${l.id}`, 303);
  });

  app.get('/ad/:id/edit', needUser, (req, reply) => {
    const l = mineOr404(req); if (!l) return app.jb.missing(req, reply);
    return view(reply, postFormView(req.c, { sub: getSub(l.sub), v: { ...l, attrs: JSON.parse(l.attrs) }, photos: photos.of(l.id), edit: l.id }));
  });
  app.post('/ad/:id/edit', needUser, (req, reply) => {
    const l = mineOr404(req); if (!l) return app.jb.missing(req, reply);
    const b = req.body ?? {}, sub = getSub(l.sub), r = readForm(b, sub);
    if (Object.keys(r.errors).length) return view(reply, postFormView(req.c, { sub, v: shown(b, r), errors: r.errors, photos: uploaded(r.values.photos, req.c.user.id), edit: l.id }), 422);
    listings.update(req.c.user, l, r.values); return reply.redirect(`/ad/${l.id}`, 303);
  });
  for (const a of ['sold', 'pause', 'resume', 'renew']) app.post(`/ad/:id/${a}`, needUser, (req, reply) => {
    const l = mineOr404(req); if (!l) return app.jb.missing(req, reply);
    if (a === 'resume' && full(req.c.user)) return app.jb.fail(req, reply, 403, req.c.L('আপনার চালু বিজ্ঞাপনের সীমা পূর্ণ', 'You have reached the ad limit'), '');
    listings.move(l, a); return reply.redirect('/me', 303);
  });
  app.post('/ad/:id/delete', needUser, async (req, reply) => { const l = mineOr404(req); if (!l) return app.jb.missing(req, reply); await listings.remove(l); return reply.redirect('/me', 303); });

  app.post('/api/photos', needUser, async (req, reply) => {
    const { c } = req; if (!limit(`up:${c.user.id}`, 150, 3600)) return app.jb.tooFast(req, reply);
    const file = await req.file(); if (!file) return reply.code(422).send({ error: c.L('ছবি পাওয়া যায়নি', 'No photo received') });
    let buf; try { buf = await file.toBuffer(); } catch { return reply.code(413).send({ error: c.L('ছবিটি বেশি বড়। ১২ এমবির কম দিন।', 'That photo is too large. Keep it under 12 MB.') }); }
    const p = await photos.add(buf, c.user.id);
    return p ? { id: p.id, url: photoUrl(p.id) } : reply.code(422).send({ error: c.L('এই ফাইলটি ছবি হিসেবে খোলা যায়নি', 'That file could not be opened as a photo') });
  });
}
