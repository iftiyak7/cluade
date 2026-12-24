import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import { site } from './helpers.js';
const s = await site(); after(() => s.close());
const seller = s.visitor(), buyer = s.visitor(), other = s.visitor(), admin = s.visitor();
await seller.signup('01714000001', 'সেলিনা'); await buyer.signup('01714000002', 'বাবু'); await other.signup('01714000003', 'অন্য'); await admin.signup('01714000004', 'অ্যাডমিন'); s.db.run("UPDATE users SET role = 'admin' WHERE id = ?", admin.id);
const id = await seller.bike(), status = (x) => s.db.one('SELECT status FROM listings WHERE id = ?', x).status;

test('an offer opens a chat both people can read and nobody else can', async () => {
  const r = await buyer.post(`/ad/${id}/offer`, { amount: '১,৩০,০০০' }); assert.equal(r.statusCode, 303); const chat = r.headers.location;
  assert.match((await seller.get('/chat')).body, /বাবু/); assert.match((await seller.get(chat)).body, /১,৩০,০০০|১\.৩ লাখ/);
  assert.equal((await seller.send('POST', chat, { json: { body: 'আসেন দেখে যান <b>' } })).json().ok, true); const p = (await buyer.get(chat)).body; assert.match(p, /আসেন দেখে যান &lt;b&gt;/);
  for (const [m, u] of [['GET', chat], ['GET', `${chat}/since/0`], ['POST', chat]]) assert.equal((await other.send(m, u, m === 'POST' ? { form: { body: 'x' } } : {})).statusCode, 404);
  assert.equal((await buyer.get(`/chat/new?ad=${id}`)).headers.location, chat, 'one chat per ad');
});
test('unread counts go up and down', async () => {
  const n = s.app.jb.notify, chat = (await buyer.get(`/chat/new?ad=${id}`)).headers.location; await seller.get(chat); assert.equal(n.unread(seller.id).chat, 0);
  await buyer.post(chat, { body: 'ভাই আছেন?' }); assert.equal(n.unread(seller.id).chat, 1); await seller.get(chat); assert.equal(n.unread(seller.id).chat, 0);
});
test('blocking stops messages both ways', async () => {
  const chat = (await buyer.get(`/chat/new?ad=${id}`)).headers.location; await seller.post(`/u/${buyer.id}/block`); assert.equal((await buyer.post(chat, { body: 'হ্যালো' })).statusCode, 403); assert.equal((await seller.post(chat, { body: 'হ্যালো' })).statusCode, 403);
  await seller.post(`/u/${buyer.id}/block`); assert.equal((await buyer.post(chat, { body: 'হ্যালো' })).statusCode, 303);
});
test('you cannot make an offer on your own ad', async () => assert.equal((await seller.post(`/ad/${id}/offer`, { amount: '5' })).headers.location, `/ad/${id}`));
test('admin pages are closed to everyone else', async () => {
  for (const v of [s.visitor(), buyer]) for (const u of ['/admin', '/admin/queue', '/admin/users', '/admin/ads', '/admin/reports', '/admin/settings']) assert.ok([303, 404, 403].includes((await v.get(u)).statusCode), u);
  assert.ok([303, 404, 403].includes((await buyer.post(`/admin/ads/${id}/reject`)).statusCode)); assert.equal(status(id), 'active');
  for (const u of ['/admin', '/admin/queue', '/admin/users', '/admin/ads?q=yamaha', '/admin/reports', '/admin/settings']) assert.equal((await admin.get(u)).statusCode, 200, u);
});
test('three reports hide an ad until an admin decides', async () => {
  const x = await seller.bike({ title: 'সন্দেহজনক বাইক' }); await buyer.post(`/ad/${x}/report`, { reason: 'fraud' }); await buyer.post(`/ad/${x}/report`, { reason: 'fraud' }); await other.post(`/ad/${x}/report`, { reason: 'fraud' }); assert.equal(status(x), 'active', 'one person counts once');
  const third = s.visitor(); await third.signup('01714000007'); await third.post(`/ad/${x}/report`, { reason: 'fraud' }); assert.equal(status(x), 'pending'); assert.equal((await buyer.get(`/ad/${x}`)).statusCode, 404);
  await admin.post(`/admin/ads/${x}/reject`, { reason: 'ভুয়া' }); assert.equal(status(x), 'rejected'); assert.match((await seller.get('/me')).body, /ভুয়া/); assert.match((await seller.get('/notifications')).body, /সরিয়ে|প্রকাশ করা যায়নি/);
});
test('review modes: every ad, first ad, flagged words', async () => {
  s.settings.set('moderation', 'all'); const a = await seller.bike(); assert.equal(status(a), 'pending'); await admin.post(`/admin/ads/${a}/approve`); assert.equal(status(a), 'active');
  s.settings.set('moderation', 'first'); const n = s.visitor(); await n.signup('01714000008'); assert.equal(status(await n.bike()), 'pending'); assert.equal(status(await seller.bike()), 'active');
  s.settings.set('moderation', 'off'); s.settings.set('flag_words', 'ইয়াবা, pistol'); assert.equal(status(await seller.bike({ descr: 'সাথে PISTOL ফ্রি' })), 'pending');
});
test('banning hides ads and ends sessions; a pending ad does not slip through', async () => {
  const b = s.visitor(); await b.signup('01714000009'); const live = await b.bike(); s.settings.set('moderation', 'all'); const wait = await b.bike(); s.settings.set('moderation', 'off');
  await admin.post(`/admin/users/${b.id}/ban`); assert.equal(status(live), 'hidden'); assert.equal((await b.get('/me')).statusCode, 303); assert.equal((await b.post('/login', { phone: '01714000009', password: 'secret12' })).statusCode, 403);
  await admin.post(`/admin/users/${b.id}/unban`); assert.equal(status(live), 'active'); assert.notEqual(status(wait), 'active');
});
test('an admin can give a new password; a moderator cannot', async () => {
  const r = await admin.post(`/admin/users/${buyer.id}/password`), pw = /class="code">([a-z0-9]{8})</.exec(r.body)[1]; assert.equal((await s.visitor().post('/login', { phone: '01714000002', password: pw })).statusCode, 303);
  await admin.post(`/admin/users/${other.id}/role`); assert.equal((await other.get('/admin/queue')).statusCode, 200); assert.ok((await other.post(`/admin/users/${seller.id}/password`)).statusCode >= 303); assert.equal((await seller.get('/me')).statusCode, 200, 'the session survived, so nothing changed');
  assert.notEqual((await other.post(`/admin/users/${admin.id}/ban`)).statusCode, 303); assert.equal(s.db.one('SELECT banned FROM users WHERE id = ?', admin.id).banned, 0);
});
test('push subscriptions only for browser makers', async () => {
  const keys = { p256dh: 'x', auth: 'y' }; assert.equal((await seller.api('/api/push', { endpoint: 'https://127.0.0.1/x', keys })).statusCode, 422); assert.equal((await seller.api('/api/push', { endpoint: 'https://evil-googleapis.com/x', keys })).statusCode, 422); assert.equal((await seller.api('/api/push', { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys })).statusCode, 200); s.db.run('DELETE FROM push_subs');
});
