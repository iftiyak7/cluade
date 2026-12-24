import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import { createServer } from 'node:http'; import { site, jpeg } from './helpers.js';
const s = await site(); after(() => s.close());

test('sign up, sign out, sign in; Bangla digits and +88 are the same number', async () => {
  const v = s.visitor(); let r = await v.signup('01711000001');
  assert.equal(r.statusCode, 303); assert.ok(v.jar.sid); assert.equal((await v.get('/me')).statusCode, 200);
  const cookie = r.headers['set-cookie']; assert.match(String(cookie), /HttpOnly/); assert.match(String(cookie), /SameSite=Lax/);
  await v.post('/logout'); assert.equal((await v.get('/me')).statusCode, 303);
  r = await v.post('/login', { phone: '+৮৮০১৭১১০০০০০১', password: 'secret12' }); assert.equal(r.statusCode, 303); assert.equal((await v.get('/me')).statusCode, 200);
  assert.equal((await s.visitor().post('/login', { phone: '01711000001', password: 'wrong-one' })).statusCode, 401);
});
test('sign-up explains what is wrong and keeps what was typed', async () => {
  const r = await s.visitor().post('/signup', { phone: '12345', name: 'করিম', password: '123' });
  assert.equal(r.statusCode, 422); assert.match(r.body, /১১ সংখ্যার/); assert.match(r.body, /অন্তত ৬ অক্ষর/); assert.match(r.body, /value="করিম"/);
  assert.equal((await s.visitor().signup('01711000001')).statusCode, 422, 'the same number twice');
});
test('passwords are not stored as typed', () => assert.ok(!JSON.stringify(s.db.all('SELECT * FROM users')).includes('secret12')));
test('guessing a password is slowed down', async () => {
  const v = s.visitor(); await s.visitor().signup('01711000009'); let last;
  for (let i = 0; i < 11; i++) last = await v.post('/login', { phone: '01711000009', password: `no${i}xxxx` });
  assert.equal(last.statusCode, 429);
});
test('after sign-in you only return to this site', async () => {
  for (const next of ['https://evil.test', '//evil.test', '/\\evil.test', 'javascript:alert(1)']) { const v = s.visitor(); await v.signup(`0181100000${Math.floor(Math.random() * 10)}`); await v.post('/logout'); }
  await s.visitor().signup('01911000001');
  for (const next of ['https://evil.test', '//evil.test', '/\\evil.test', 'javascript:alert(1)']) assert.equal((await s.visitor().post('/login', { phone: '01911000001', password: 'secret12', next })).headers.location, '/');
  assert.equal((await s.visitor().post('/login', { phone: '01911000001', password: 'secret12', next: '/chat?x=1' })).headers.location, '/chat?x=1');
});
test('requests sent from another site are refused', async () => {
  const v = s.visitor(); await v.signup('01711000002');
  for (const headers of [{ origin: 'https://evil.test' }, { 'sec-fetch-site': 'cross-site' }, { origin: 'null' }]) assert.equal((await v.post('/me/delete', { password: 'secret12' }, { headers })).statusCode, 403);
  assert.ok(s.db.one('SELECT 1 AS ok FROM users WHERE phone = ?', '01711000002'));
});
test('changing the password signs out other phones', async () => {
  const a = s.visitor(), b = s.visitor(); await a.signup('01711000003'); await b.post('/login', { phone: '01711000003', password: 'secret12' });
  assert.equal((await a.post('/me/password', { current: 'bad', password: 'newsecret' })).statusCode, 422);
  assert.equal((await a.post('/me/password', { current: 'secret12', password: 'newsecret' })).statusCode, 303);
  assert.equal((await a.get('/me')).statusCode, 200); assert.equal((await b.get('/me')).statusCode, 303);
});
test('deleting an account removes ads, photos and messages', async () => {
  const v = s.visitor(); await v.signup('01711000004'); const p = (await v.upload(await jpeg())).json(); const id = await v.bike({ photos: p.id });
  const o = s.visitor(); await o.signup('01711000005'); await o.post(`/ad/${id}/offer`, { amount: '100000' });
  assert.equal((await o.get(p.url)).statusCode, 200);
  assert.equal((await v.post('/me/delete', { password: 'nope-nope' })).statusCode, 422); assert.equal((await v.post('/me/delete', { password: 'secret12' })).statusCode, 303);
  assert.equal((await o.get(`/ad/${id}`)).statusCode, 404); assert.equal((await o.get(p.url)).statusCode, 404);
  assert.equal(s.db.one('SELECT COUNT(*) AS n FROM messages').n, 0); assert.equal(s.db.one('SELECT COUNT(*) AS n FROM listings_fts WHERE rowid = ?', id).n, 0);
});
test('language choice is remembered', async () => { const v = s.visitor(); assert.match((await v.get('/')).body, /<html lang="bn"/); await v.get('/lang/en?next=/search'); assert.match((await v.get('/')).body, /<html lang="en"/); });
test('every page forbids foreign scripts and framing', async () => { const h = (await s.visitor().get('/')).headers; assert.match(h['content-security-policy'], /script-src 'self'/); assert.match(h['content-security-policy'], /frame-ancestors 'none'/); assert.equal(h['x-content-type-options'], 'nosniff'); });

test('with an SMS gateway: code to join, wrong codes, password reset', async () => {
  const sent = []; const gw = createServer((q, r) => { sent.push(new URL(q.url, 'http://x').searchParams); r.end('ok'); }); await new Promise((ok) => gw.listen(0, '127.0.0.1', ok));
  const t = await site({ smsUrl: `http://127.0.0.1:${gw.address().port}/send?to={phone}&text={message}` });
  try {
    const v = t.visitor(), code = () => /\d{6}/.exec(sent.at(-1).get('text'))[0], P = '01811222333';
    assert.equal((await v.signup(P)).statusCode, 200); assert.equal(sent[0].get('to'), `88${P}`); assert.equal(t.db.one('SELECT COUNT(*) AS n FROM users').n, 0, 'no account before the code');
    assert.equal((await v.post('/signup/verify', { phone: P, code: '000000' })).statusCode, 422);
    assert.equal((await v.post('/signup/verify', { phone: P, code: code() })).statusCode, 303); assert.equal(t.db.one('SELECT verified FROM users').verified, 1);
    const f = t.visitor(); assert.equal((await f.post('/forgot', { phone: P })).statusCode, 200);
    const other = await f.post('/forgot', { phone: '01899999999' }); assert.equal(other.statusCode, 200); assert.equal(sent.length, 2, 'nothing is sent to a number without an account');
    const good = code(); for (let i = 0; i < 5; i++) await f.post('/forgot/reset', { phone: P, code: '111111', password: 'brandnew1' });
    assert.equal((await f.post('/forgot/reset', { phone: P, code: good, password: 'brandnew1' })).statusCode, 422, 'five wrong tries burn the code');
    await f.post('/forgot', { phone: P }); assert.equal((await f.post('/forgot/reset', { phone: P, code: code(), password: 'brandnew1' })).statusCode, 303);
    assert.equal((await t.visitor().post('/login', { phone: P, password: 'brandnew1' })).statusCode, 303); assert.equal((await v.get('/me')).statusCode, 303, 'old session ended');
  } finally { await t.close(); gw.close(); }
});
