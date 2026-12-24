import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import { site } from './helpers.js';
const s = await site(); after(() => s.close());
const v = s.visitor(); await v.signup('01713000001'); s.settings.set('max_active', 500);
const post = async (sub, title, o = {}) => { const r = await v.post(`/post/${sub}`, { title, price: '1000', price_type: 'fixed', upazila: 'sadar', phone: '01712345678', ...o }); return Number(/posted=(\d+)/.exec(r.headers.location)[1]); };
const id = {
  bike: await post('motorbike', 'Yamaha FZS ভার্সন ৩', { price: '180000', a_brand: 'Yamaha', a_year: '2020', upazila: 'sharsha' }), fzs2: await post('motorbike', 'পুরোনো হোন্ডা', { price: '45000', cond: 'used', a_year: '2010' }),
  flat: await post('flat', '৩ বেডের বাসা উপশহরে', { kind: 'rent', price: '12000', a_beds: '3' }), land: await post('land', 'রাস্তার পাশে জমি', { price: '500000' }), phone: await post('phone', 'Redmi Note 12', { price: '15000' }), fridge: await post('fridge', 'ওয়ালটন ফ্রিজ', { price: '20000' }), cow: await post('cattle', 'দেশি গরু', { price: '90000', upazila: 'keshabpur' }),
};
const hits = async (qs) => [...(await v.get(`/search?${qs}`)).body.matchAll(/<h[23][^>]*class="card-title|href="\/ad\/(\d+)/g)].map((m) => Number(m[1])).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
const q = (t, more = '') => hits(`q=${encodeURIComponent(t)}${more}`);

test('Bangla, English and Banglish find the same things', async () => {
  for (const [words, want] of [[['বাইক', 'bike', 'motorcycle', 'মোটরসাইকেল', 'yamaha', 'FZS', 'ইয়ামাহা'], id.bike], [['জমি', 'jomi', 'land', 'zomi'], id.land], [['গরু', 'goru', 'cow'], id.cow], [['ফ্রিজ', 'fridge', 'refrigerator'], id.fridge], [['basa', 'vara', 'flat', 'ফ্ল্যাট', 'বাসা ভাড়া'], id.flat], [['redmi', 'mobile', 'মোবাইল', 'phone', 'ফোন'], id.phone]]) for (const w of words) assert.ok((await q(w)).includes(want), `"${w}" should find ad ${want}`);
  assert.ok(!(await q('গরু')).includes(id.bike));
});
test('small spelling mistakes are repaired, and the page says so', async () => {
  for (const [w, want] of [['yamha', id.bike], ['refrigarator', id.fridge], ['mobail', id.phone], ['moterbike', id.bike]]) assert.ok((await q(w)).includes(want), w);
  assert.match((await v.get('/search?q=yamha')).body, /yamaha/); assert.doesNotMatch((await v.get('/search?q=yamaha')).body, /class="near"/);
});
test('part of a word is enough', async () => { assert.ok((await q('yama')).includes(id.bike)); assert.ok((await q('উপশহ')).includes(id.flat)); assert.ok((await q('fz')).includes(id.bike)); });
test('filters', async () => {
  assert.deepEqual(await hits('upazila=keshabpur'), [id.cow]); assert.deepEqual(await hits('sub=flat&kind=rent'), [id.flat]); assert.deepEqual((await hits('sub=motorbike&max=50000')), [id.fzs2]); assert.deepEqual(await hits('sub=motorbike&min=100000&max=2000000'), [id.bike]);
  assert.deepEqual(await hits('sub=flat&beds=3'), [id.flat]); assert.deepEqual(await hits('sub=flat&beds=2'), []);
  assert.deepEqual((await hits('cat=vehicles&sort=low')), [id.fzs2, id.bike]); assert.deepEqual((await hits('cat=vehicles&sort=high')), [id.bike, id.fzs2]);
});
test('nothing there: near results or a clear message', async () => { const r = await v.get('/search?q=zzzzqqq'); assert.equal(r.statusCode, 200); assert.match(r.body, /এখানে এখনো কোনো বিজ্ঞাপন নেই/); });
test('suggestions while typing', async () => { const r = (await v.get('/api/suggest?q=bai')).json(); assert.ok(Array.isArray(r)); const m = (await v.get(`/api/suggest?q=${encodeURIComponent('মোট')}`)).json(); assert.ok(m.some((x) => x.url.includes('motorbike'))); });
test('a saved search tells you about a new matching ad, and only that', async () => {
  const w = s.visitor(); await w.signup('01713000002'); await w.post('/me/searches', { query: 'sub=laptop&max=40000' });
  await post('laptop', 'Dell দামি ল্যাপটপ', { price: '90000' }); assert.equal(s.db.one('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ?', w.id).n, 0);
  await post('laptop', 'HP সস্তা ল্যাপটপ', { price: '25000' }); assert.match((await w.get('/notifications')).body, /HP সস্তা ল্যাপটপ/);
});
