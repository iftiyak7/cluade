import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { buildApp } from '../src/app.js';

/** A fresh site with an empty database in memory. */
export async function site(extra = {}) {
  const photoDir = mkdtempSync(join(tmpdir(), 'jb-'));
  const app = await buildApp({ dataDir: ':memory:', photoDir, siteUrl: 'http://site.test', siteName: ['যশোর বাজার', 'Jashore Bazar'], contactEmail: '', smsUrl: '', production: false, secureCookies: false, logLevel: 'silent', ...extra });
  await app.ready();
  return { app, db: app.jb.db, settings: app.jb.settings, photoDir, visitor: (ip) => new Visitor(app, ip), async close() { await app.close(); rmSync(photoDir, { recursive: true, force: true }); } };
}
let n = 0;
export class Visitor {
  jar = {};
  constructor(app, ip = `10.9.${Math.floor(n / 250)}.${n++ % 250}`) { this.app = app; this.ip = ip; }
  async send(method, url, { form, json, headers = {}, payload } = {}) {
    const h = { host: 'site.test', cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '), ...(method === 'GET' ? {} : { origin: 'http://site.test', 'sec-fetch-site': 'same-origin' }), ...headers };
    if (form) { payload = new URLSearchParams(form).toString(); h['content-type'] = 'application/x-www-form-urlencoded'; }
    if (json) { payload = JSON.stringify(json); h['content-type'] = 'application/json'; h.accept = 'application/json'; }
    const r = await this.app.inject({ method, url, headers: h, payload, remoteAddress: this.ip });
    for (const c of r.cookies) if (c.value === '' || c.maxAge === 0) delete this.jar[c.name]; else this.jar[c.name] = c.value;
    return r;
  }
  get(url, o) { return this.send('GET', url, o); }
  post(url, form = {}, o = {}) { return this.send('POST', url, { form, ...o }); }
  api(url, json = {}) { return this.send('POST', url, { json }); }
  async signup(phone, name = 'রহিম', password = 'secret12') { const r = await this.post('/signup', { phone, name, password }); this.id = this.app.jb.db.one('SELECT id FROM users WHERE phone = ?', phone)?.id; return r; }
  async upload(buf) {
    const b = '----jbtest', payload = Buffer.concat([Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="photo"; filename="p.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`), buf, Buffer.from(`\r\n--${b}--\r\n`)]);
    return this.send('POST', '/api/photos', { payload, headers: { 'content-type': `multipart/form-data; boundary=${b}`, accept: 'application/json' } });
  }
  /** Posts a bike and returns its id. */
  async bike(over = {}) {
    const r = await this.post('/post/motorbike', { kind: 'sell', title: 'Yamaha FZS V2 ভালো কন্ডিশন', descr: 'নিজে চালাই', price: '১,৪৫,০০০', price_type: 'negotiable', cond: 'used', upazila: 'sadar', area: 'দড়াটানা', phone: '01712345678', whatsapp: '1', a_brand: 'Yamaha', a_model: 'FZS V2', a_year: '2019', ...over });
    return Number(/posted=(\d+)/.exec(r.headers.location ?? '')?.[1]) || r;
  }
}
export const jpeg = (o = {}) => sharp({ create: { width: 900, height: 600, channels: 3, background: '#c33' } }).jpeg().withExif({ IFD0: { Make: 'SpyCam' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '23/1 10/1 0/1' }, ...o }).toBuffer();
