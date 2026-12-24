import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { join } from 'node:path'; import sharp from 'sharp'; import { site, jpeg } from './helpers.js';
import { CATEGORIES } from '../src/data/catalog.js';
const s = await site(); after(() => s.close());
const seller = s.visitor(), buyer = s.visitor(), guest = s.visitor(); await seller.signup('01712000001', 'বিক্রেতা'); await buyer.signup('01712000002', 'ক্রেতা');
const find = async (q) => (await guest.get(`/search?q=${encodeURIComponent(q)}`)).body;

test('a posted ad goes live, with Bangla digits in the price', async () => {
  const id = await seller.bike(), l = s.db.one('SELECT * FROM listings WHERE id = ?', id); assert.equal(l.price, 145000); assert.equal(l.status, 'active');
  const r = await guest.get(`/ad/${id}`); assert.equal(r.statusCode, 200); assert.match(r.body, /৳১\.৪৫ লাখ/); assert.match(r.body, /১ লাখ ৪৫ হাজার টাকা/); assert.match(r.body, /দড়াটানা/);
  assert.ok(!r.body.includes('01712345678') && !r.body.includes('০১৭১২৩৪৫৬৭৮'), 'the number is not in the page');
  const p = (await guest.api(`/api/ad/${id}/phone`)).json(); assert.equal(p.phone, '01712345678'); assert.match(p.wa, /^https:\/\/wa\.me\/8801712345678/);
});
test('visitors must sign in to post', async () => { const r = await guest.get('/post/flat'); assert.equal(r.statusCode, 303); assert.match(r.headers.location, /^\/login\?next=/); });
test('a bad form comes back with messages and the typed values', async () => {
  const r = await seller.post('/post/motorbike', { title: 'abc', price: 'অনেক', upazila: 'dhaka', phone: '999', descr: 'আমার কথা' });
  assert.equal(r.statusCode, 422); for (const t of [/৫টি অক্ষর/, /দাম শুধু সংখ্যায়/, /উপজেলা বেছে নিন/, /১১ সংখ্যার/, /আমার কথা/]) assert.match(r.body, t);
});
test('text from people is never run as code', async () => {
  const id = await seller.bike({ title: '<script>alert(1)</script> bike', descr: '"><img src=x onerror=alert(1)></script><script>', area: '<b>x' }), r = (await guest.get(`/ad/${id}`)).body;
  assert.ok(!/<script>alert|<img src=x|<b>x/.test(r)); assert.match(r, /&lt;script&gt;/);
});
test('every category can be posted to and shown, in both languages', async () => {
  const en = s.visitor(); await en.get('/lang/en'); let n = 0;
  for (const c of CATEGORIES) for (const sub of c.subs) {
    const attrs = Object.fromEntries(sub.fields.map((f) => [`a_${f.id}`, f.type === 'select' ? f.options[0].v : f.type === 'number' ? String(Math.max(f.min, 1)) : 'ক খ']));
    assert.equal((await seller.get(`/post/${sub.id}`)).statusCode, 200, sub.id); s.db.run('UPDATE listings SET status = ? WHERE id > 0', 'sold');
    const v = s.visitor(); await v.signup(`0151${String(1000000 + n++)}`);
    const r = await v.post(`/post/${sub.id}`, { title: `${sub.name[0]} নমুনা`, price: '500', price_type: 'fixed', upazila: 'sharsha', phone: '01512345678', ...attrs }); assert.equal(r.statusCode, 303, sub.id);
    const id = /posted=(\d+)/.exec(r.headers.location)[1]; for (const w of [guest, en]) { const p = await w.get(`/ad/${id}`); assert.equal(p.statusCode, 200, sub.id); assert.ok(!/undefined|\[object|NaN/.test(p.body), sub.id); assert.equal((await w.get(`/search?sub=${sub.id}`)).statusCode, 200); }
  }
});
test('only the owner can change an ad', async () => {
  const id = await seller.bike({ title: 'মালিকের বাইক' });
  for (const a of ['edit', 'sold', 'pause', 'delete']) assert.equal((await buyer.post(`/ad/${id}/${a}`, { title: 'হাইজ্যাক' })).statusCode, 404);
  assert.equal((await buyer.get(`/ad/${id}/edit`)).statusCode, 404); assert.equal(s.db.one('SELECT title, status FROM listings WHERE id = ?', id).title, 'মালিকের বাইক');
});
test('sold, pause, resume, delete', async () => {
  const id = await seller.bike({ title: 'অবস্থা বদলের বাইক' }), st = () => s.db.one('SELECT status FROM listings WHERE id = ?', id)?.status;
  await seller.post(`/ad/${id}/pause`); assert.equal(st(), 'paused'); assert.equal((await guest.get(`/ad/${id}`)).statusCode, 404); assert.equal((await seller.get(`/ad/${id}`)).statusCode, 200);
  await seller.post(`/ad/${id}/resume`); assert.equal(st(), 'active'); await seller.post(`/ad/${id}/sold`); assert.equal(st(), 'sold');
  assert.equal((await guest.api(`/api/ad/${id}/phone`)).statusCode, 404, 'no number once sold'); assert.ok(!(await find('অবস্থা বদলের')).includes(`/ad/${id}-`));
  await seller.post(`/ad/${id}/delete`); assert.equal(st(), undefined);
});
test('a price cut shows the old price and tells people who saved the ad', async () => {
  const id = await seller.bike({ title: 'দাম কমার বাইক' }); assert.equal((await buyer.api(`/api/ad/${id}/fav`)).json().on, true);
  await seller.post(`/ad/${id}/edit`, { title: 'দাম কমার বাইক', price: '120000', price_type: 'fixed', upazila: 'sadar', phone: '01712345678' });
  const l = s.db.one('SELECT price, old_price FROM listings WHERE id = ?', id); assert.deepEqual([l.price, l.old_price], [120000, 145000]); assert.match((await buyer.get('/notifications')).body, /দাম কমেছে/);
  assert.equal((await buyer.api(`/api/ad/${id}/fav`)).json().on, false); const r = await guest.api(`/api/ad/${id}/fav`); assert.equal(r.statusCode, 401); assert.ok(r.json().login);
});
test('photos are re-encoded without location data', async () => {
  const raw = await jpeg(); assert.ok(raw.includes('SpyCam')); const r = await seller.upload(raw); assert.equal(r.statusCode, 200); const { id, url } = r.json();
  const dir = join(s.photoDir, 'photos', id.slice(0, 2)); for (const f of readdirSync(dir).filter((x) => x.startsWith(id))) { const b = readFileSync(join(dir, f)), m = await sharp(b).metadata(); assert.equal(m.format, 'webp'); assert.equal(m.exif, undefined); assert.ok(!b.includes('SpyCam')); }
  assert.equal((await guest.get(url)).headers['content-type'], 'image/webp');
  for (const bad of [Buffer.from('not a photo'), Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')]) assert.equal((await seller.upload(bad)).statusCode, 422);
  assert.equal((await guest.upload(raw)).statusCode, 401);
  // Someone else's photo cannot be attached.
  const mine = await buyer.bike({ photos: id }); assert.equal(s.db.one('SELECT COUNT(*) AS n FROM photos WHERE listing_id = ?', mine).n, 0);
  const own = await seller.bike({ photos: id }); assert.match((await guest.get(`/ad/${own}`)).body, new RegExp(id)); assert.equal((await guest.get(`/og/${id}.jpg`)).headers['content-type'], 'image/jpeg');
});
test('expired ads leave the site', async () => { const id = await seller.bike({ title: 'মেয়াদ শেষের বাইক' }); s.db.run('UPDATE listings SET expires_at = 1 WHERE id = ?', id); assert.ok(!(await find('মেয়াদ শেষের')).includes(`/ad/${id}-`)); });
test('the ad limit per person holds', async () => {
  const v = s.visitor(); await v.signup('01712000010'); s.settings.set('max_active', 2); await v.bike(); await v.bike(); const r = await v.bike(); s.settings.set('max_active', 50); assert.equal(r.statusCode, 403);
});
test('odd addresses do not break pages', async () => {
  for (const u of ['/ad/abc', '/ad/999999', '/ad/0', '/u/zzz', '/chat/xx', '/search?min=abc&max=-5&page=-3&sort=drop&cat=x&sub=y&upazila=z', '/search?q=%22%20OR%20*', "/search?q=%27%3B--", '/search?q=%', '/og/..%2f..%2fetc%2fpasswd', '/p/..%2f..%2fjashore.db', '/search?cat=a&cat=b&q=1&q=2']) { const r = await seller.get(u); assert.ok(r.statusCode < 500, `${u} gave ${r.statusCode}`); assert.ok(!r.body.includes('SQLite format')); }
});
