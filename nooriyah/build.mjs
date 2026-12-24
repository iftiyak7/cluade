// NOORIYAH ওয়েবসাইট বানায়: node nooriyah/build.mjs
// src/ থেকে পড়ে public/ ফোল্ডারে তৈরি HTML, CSS, JS আর ছবি রাখে। কোনো বাড়তি প্যাকেজ লাগে না।
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, categories, products, reviews, best, promise, normal } from './src/data.mjs';
import * as policy from './src/policies.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
const out = join(here, 'public');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const bn = (n) => Number(n).toLocaleString('en-IN').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
const taka = (n) => `৳${bn(n)}`;
const cat = (id) => categories.find((c) => c.id === id);
const inCat = (id) => products.filter((p) => p.cat === id);
const WA = `https://wa.me/${site.whatsapp}`;
const wa = (text) => `${WA}?text=${encodeURIComponent(text)}`;

const ICONS = {
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  bag: '<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>',
  menu: '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  trash: '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  lab: '<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>',
  cash: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  phone: '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  pause: '<path d="M10 5v14"/><path d="M15 5v14"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  open: '<path d="M12 22v-9"/><path d="M15.17 2.21a1.67 1.67 0 0 1 1.63 0L21 4.57a1.93 1.93 0 0 1 0 3.36L8.82 14.79a1.66 1.66 0 0 1-1.64 0L3 12.43a1.93 1.93 0 0 1 0-3.36z"/><path d="M20 13v3.87a2.06 2.06 0 0 1-1.11 1.83l-6 3.08a1.93 1.93 0 0 1-1.78 0l-6-3.08A2.06 2.06 0 0 1 4 16.87V13"/><path d="M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.64 1.64 0 0 0 1.63 0z"/>',
  shelf: '<path d="M3 21V3"/><path d="M21 21V3"/><path d="M3 11h18"/><path d="M3 20h18"/><path d="M8 11V6"/><path d="M12 11V6"/><path d="M16 20v-5"/>',
};
const icon = (n, cls = '') => `<svg class="icon${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const waIcon = '<svg class="brand-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';

// webp ফাইলের মাপ, যাতে ছবি লোড হওয়ার সময় পেজ না লাফায়
const webpSize = (file) => {
  const b = readFileSync(file);
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
};
const img = (name, alt, attrs = '') => {
  const [w, h] = webpSize(join(src, 'img', `${name}.webp`));
  return `<img src="img/${name}.webp" alt="${esc(alt)}" width="${w}" height="${h}"${attrs ? ` ${attrs}` : ''}>`;
};

const free = (n) => (n ? taka(n) : 'ফ্রি');
const chargeLine = site.deliveryCharge ? `যশোর শহরে ${free(site.deliveryCharge.jashore)}, সারা দেশে ${free(site.deliveryCharge.outside)}` : 'সারা বাংলাদেশে, কুরিয়ারে';

// ── ছোট অংশ ─────────────────────────────────
const known = (p) => p.sizes.filter((s) => s.price);
const gone = (p) => p.stock === false;
const defaultSize = (p) => {
  const there = p.sizes.filter((s) => !s.out);
  const from = there.length ? there : p.sizes;
  return from.find((s) => s.pick) || from[0];
};
const sizeOf = (p, label) => p.sizes.find((s) => s.label === label) || defaultSize(p);
const picOf = (p, s = defaultSize(p)) => s.img || p.img;
const highOf = (p, s = defaultSize(p)) => s.h || p.size || 100;
const tagPrice = (p, s = defaultSize(p), mark = false) => {
  if (gone(p)) return '<span class="ask">এখন স্টকে নেই</span>';
  if (s.price) return `<span class="price"><small>${s.label}${mark && p.lab ? `<span class="mark">${icon('lab')}পরীক্ষিত</span>` : ''}</small><b>${taka(s.price)}</b>${s.was ? ` <s>${taka(s.was)}</s>` : ''}</span>`;
  return `<span class="price"><small>${s.label}</small><b class="ask">দাম জেনে নিন</b></span>`;
};
const addBtn = (p, s = defaultSize(p)) => (gone(p)
  ? `<a class="btn btn-line add-gone" href="${p.slug}.html">এলে জানান</a>`
  : `<button class="btn add" type="button" data-add="${p.slug}" data-size="${s.label}" aria-label="${p.name}, ${s.label} ব্যাগে রাখুন"><span class="add-go">ব্যাগে রাখুন</span><span class="add-ok">${icon('check')}রাখা হয়েছে</span></button>`);
// ছোট ছবি (নাম-s.webp): কার্ড, ব্যাগ আর খোঁজার তালিকায়, যাতে ফোনে তাড়াতাড়ি আসে
const WARM = new Set(['honey', 'gur', 'dates']); // এদের ছবির পেছনে ক্রিম রং, বাকিদের হালকা সবুজ
const small = (p, s, eager) => img(`${picOf(p, s)}-s`, '', eager ? '' : 'loading="lazy"');
const item = (p, { size, eager = false } = {}) => {
  const s = sizeOf(p, size);
  const off = s.was && s.price && !gone(p) ? s.was - s.price : 0;
  return `<li class="card${gone(p) ? ' gone' : ''}"${WARM.has(p.cat) ? ' data-warm' : ''}>
        <a class="cpic" href="${p.slug}.html" tabindex="-1" aria-hidden="true">${small(p, s, eager)}${gone(p) ? '<span class="badge badge-out">স্টকে নেই</span>' : off ? `<span class="badge">${taka(off)} ছাড়</span>` : ''}</a>
        <a class="pname" href="${p.slug}.html">${p.name}</a>
        ${gone(p) ? `<span class="price"><small>${s.label}</small><span class="gone-t">এখন স্টকে নেই</span></span>` : tagPrice(p, s, true)}
        ${addBtn(p, s)}
      </li>`;
};
const cards = (list, cls = 'cards') => `<ul class="${cls}">
      ${list.join('\n      ')}
    </ul>`;
const onShelf = (id) => [...inCat(id)].sort((a, x) => gone(a) - gone(x));
const fold = ([q, ...a], open) => `<details class="fold"${open ? ' open' : ''}><summary>${q}${icon('down')}</summary>${a.map((x) => `<p>${x}</p>`).join('')}</details>`;
const promiseTable = `<table>
        <thead><tr><th scope="col">কী হয়েছে</th><th scope="col">কতক্ষণের মধ্যে জানাবেন</th><th scope="col">কী পাবেন</th></tr></thead>
        <tbody>${promise.map(([a, b, c]) => `
          <tr><th scope="row">${a}</th><td data-l="জানাবেন">${b}</td><td data-l="পাবেন">${c}</td></tr>`).join('')}
        </tbody>
      </table>`;
const labItem = (p) => `<li><a class="tpic" href="${p.slug}.html" tabindex="-1" aria-hidden="true">${small(p, defaultSize(p))}</a><a class="tname" href="${p.slug}.html">${p.name}</a>${gone(p) ? '<span class="gone-t">এখন স্টকে নেই</span>' : tagPrice(p)}</li>`;
const tested = products.filter((p) => p.lab);

const NAV = [['shop.html', 'দোকান'], ['promise.html', 'যাচাই ও ফেরত'], ['about.html', 'আমাদের কথা'], ['contact.html', 'যোগাযোগ']];

const store = {
  '@type': 'GroceryStore', '@id': `${site.url}/#store`, name: site.name, alternateName: site.nameBn, url: site.url, telephone: site.phoneIntl, email: site.email,
  image: `${site.url}/img/share.jpg`, logo: `${site.url}/img/logo-green.webp`, sameAs: [site.facebook, site.instagram, site.tiktok], hasMap: site.map, paymentAccepted: 'Cash on Delivery, bKash, Nagad', currenciesAccepted: 'BDT',
  address: { '@type': 'PostalAddress', streetAddress: 'Jamrultala', addressLocality: 'Jashore Sadar', addressRegion: 'Jashore', addressCountry: 'BD' },
};

const page = ({ file, title, desc, body, current = file, ld = [], order = true, head = '', bar = '' }) => {
  const url = `${site.url}/${file === 'index.html' ? '' : file}`;
  const mark = (h) => (h === current ? ' aria-current="page"' : '');
  return { file, html: `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NOORIYAH">
<meta property="og:locale" content="bn_BD">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/img/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#09784e">
<link rel="icon" href="img/icon.png" type="image/png">
<link rel="apple-touch-icon" href="img/icon.png">
<link rel="preload" href="fonts/anek-bangla-bn.woff2" as="font" type="font/woff2" crossorigin>
${head}<link rel="stylesheet" href="site.css">
<script>document.documentElement.classList.add('js')</script>
<script src="products.js" defer></script>
<script src="app.js" defer></script>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [store, ...ld] }).replace(/</g, '\\u003c')}</script>
</head>
<body${bar ? ' class="has-bar"' : ''}>
<a class="skip" href="#main">মূল লেখায় যান</a>
<header class="top">
  <div class="container top-in">
    <a class="logo" href="index.html" aria-label="NOORIYAH, হোমে যান">${img('logo-white', '')}</a>
    <button class="find" type="button" data-open="search">${icon('search')}<span>মধু, তেল, গুড় খুঁজুন</span></button>
    <nav aria-label="প্রধান মেনু">${NAV.map(([h, t]) => `<a href="${h}"${mark(h)}>${t}</a>`).join('')}</nav>
    <a class="tool bag-link" href="bag.html" data-bag-link>${icon('bag')}<span class="txt">ব্যাগ</span><span class="count" data-count data-n="0">০</span></a>
  </div>
</header>
<main id="main">
${body}
</main>
${order ? orderBand : ''}
<footer class="foot">
  <div class="container">
    <div class="foot-in">
      <div>
        ${img('logo-white', 'NOORIYAH', 'loading="lazy"')}
        <address>${site.address}<br>ফোন ও WhatsApp: ${site.phone}<br>${site.email}${site.tradeLicence ? `<br>ট্রেড লাইসেন্স: ${site.tradeLicence}` : ''}</address>
      </div>
      <nav aria-label="পণ্যের তাক"><ul class="two">${categories.map((c) => `<li><a href="shop.html#${c.id}">${c.name}</a></li>`).join('')}</ul></nav>
      <nav aria-label="দোকানের নিয়ম"><ul>
        <li><a href="returns.html">ফেরত ও রিফান্ড</a></li>
        <li><a href="terms.html">শর্তাবলী</a></li>
        <li><a href="privacy.html">গোপনীয়তা</a></li>
        <li><a href="contact.html">যোগাযোগ</a></li>
      </ul></nav>
      <nav aria-label="সোশ্যাল মিডিয়া"><ul>
        <li><a href="${site.facebook}">Facebook</a></li>
        <li><a href="${site.instagram}">Instagram</a></li>
        <li><a href="${site.tiktok}">TikTok</a></li>
        <li><a href="${site.map}">ম্যাপে দোকান</a></li>
      </ul></nav>
    </div>
    <small>© ২০২৬ নুরিয়াহ, যশোর। আমরা কখনো পিন বা ওটিপি চাই না।</small>
  </div>
</footer>
${bar || `<nav class="thumbbar" aria-label="দ্রুত মেনু">
  <a href="index.html"${mark('index.html')}>${icon('home')}হোম</a>
  <a href="shop.html"${mark('shop.html')}>${icon('shelf')}দোকান</a>
  <a href="${esc(wa('আসসালামু আলাইকুম, একটা কথা জানতে চাই।'))}">${waIcon}WhatsApp</a>
  <button type="button" data-open="menu">${icon('menu')}মেনু</button>
</nav>`}
<dialog class="search" id="search" aria-label="পণ্য খুঁজুন">
  <form class="search-top" id="search-form">
    <input id="q" type="search" autocomplete="off" enterkeyhint="search" aria-label="পণ্যের নাম" placeholder="মধু, tel, chia…">
    <button class="tool" type="button" data-close aria-label="বন্ধ করুন">${icon('x')}</button>
  </form>
  <ul class="hits" id="hits"></ul>
  <p class="nohit" id="nohit" hidden>এই নামে কিছু পেলাম না। WhatsApp-এ ${site.phone} নম্বরে জিজ্ঞেস করুন, থাকলে বলে দেব।</p>
  <p class="visually-hidden" role="status" id="hit-count"></p>
</dialog>
<dialog class="menu" id="menu" aria-label="মেনু">
  <div class="search-top"><b>মেনু</b><button class="tool" type="button" data-close aria-label="বন্ধ করুন">${icon('x')}</button></div>
  <ul>
    ${[['index.html', 'হোম'], ...NAV, ['returns.html', 'ফেরত ও রিফান্ড'], ['bag.html', 'আপনার ব্যাগ']].map(([h, t]) => `<li><a href="${h}"${mark(h)}>${t}${icon('right')}</a></li>`).join('')}
  </ul>
  <div class="menu-call"><a class="btn btn-main" href="tel:${site.phoneIntl}">${icon('phone')}${site.phone}</a><p>কল ধরি ${site.callHours}</p></div>
</dialog>
<p class="visually-hidden" role="status" id="say"></p>
</body>
</html>
` };
};

const orderBand = `<section class="order container" aria-labelledby="order-h">
  <div class="order-in">
    <img src="img/hero-900.webp" width="900" height="635" alt="" loading="lazy">
    <div class="order-copy">
      <h2 id="order-h">ফোনেই অর্ডার করতে চান?</h2>
      <p>কল ধরি ${site.callHours}। WhatsApp-এ যেকোনো সময় লিখে রাখুন।</p>
    </div>
    <div class="acts">
      <a class="btn btn-main" href="${esc(wa('আসসালামু আলাইকুম, NOORIYAH থেকে অর্ডার করতে চাই।'))}">${waIcon}WhatsApp-এ অর্ডার</a>
      <a class="btn btn-line" href="tel:${site.phoneIntl}">${icon('phone')}${site.phone}</a>
    </div>
  </div>
</section>`;

// ── হোম ─────────────────────────────────────
// হোমের ক্যাটাগরি: [তাক, ছবি]
const CATPICS = [['honey', 'kalojira-honey-500'], ['oil', 'mustard-oil-5l'], ['gur', 'jhola-gur'], ['spice', 'chilli'], ['nuts', 'cashew'], ['dates', 'ajwa'], ['super', 'beetroot-powder']];
// হোমের সারি: [শিরোনাম, লিংক, পণ্য]; পণ্যের পরে সাইজ দিলে সেই সাইজ দেখায়
const ROWS = {
  honey: ['মধু', 'honey', onShelf('honey').map((p) => [p.slug])],
  kitchen: ['তেল ও মসলা', 'oil', [['mustard-oil', '১ লিটার'], ['kalojira-oil'], ['turmeric'], ['chilli'], ['masala-combo']]],
  nuts: ['খেজুর, বাদাম ও বীজ', 'nuts', [['sukkari'], ['cashew'], ['almond'], ['pumpkin-seed'], ['golden-raisin']]],
};
const bySlug = (s) => products.find((p) => p.slug === s);
const row = (key) => {
  const [title, id, list] = ROWS[key];
  return `<section class="sec row" aria-labelledby="row-${key}">
  <div class="container">
    <div class="sec-head"><h2 id="row-${key}">${title}</h2><a class="more" href="shop.html#${id}">সব দেখুন${icon('right')}</a></div>
    ${cards(list.map(([s, size]) => item(bySlug(s), { size })), 'cards rail')}
  </div>
</section>`;
};
// হোমের স্লাইডার। cut: ছবির বাঁ দিকের বাঁক (২৫৬০x১০৮৬ মাপে), ছবি: slide-নাম-p (ফোন), -1280, -2000
const SLIDES = [
  { pic: 'gur', slug: 'jhola-gur', href: 'shop.html#gur', h: 'শীতের রস, যশোরের গুড়', p: 'ঝোলা আর দানাদার, দুটোই আমাদের নিজেদের তত্ত্বাবধানে তৈরি।', go: 'গুড় দেখুন', alt: 'মাঠের ধারে কাঠের টেবিলে NOORIYAH ঝোলা গুড় আর দানাদার গুড়ের জার, পাশে রসের হাঁড়ি', cut: 'gur' },
  { pic: 'oil', slug: 'mustard-oil', h: 'কাঠের ঘানির সরিষার তেল', p: 'দেশি সরিষার প্রথম চাপের তেল, JUST ল্যাবে পরীক্ষিত।', go: 'তেল নিন', alt: 'সরিষা ক্ষেতের সামনে NOORIYAH ৫ লিটার সরিষার তেল, পাশে সরিষার ফুল আর দানা', cut: 'oil' },
  { pic: 'ajwa', slug: 'ajwa', h: 'আজওয়া খেজুর', p: 'ইফতার, নাস্তা আর মেহমানদারির জন্য।', go: 'খেজুর নিন', alt: 'কাঠের বাটিতে আজওয়া খেজুর', cut: 'ajwa' },
  { pic: 'masala', slug: 'masala-combo', h: 'চার মসলা, এক কম্বো', p: 'হলুদ, ধনিয়া, মরিচ আর জিরা গুঁড়া একসাথে।', go: 'কম্বো নিন', alt: 'NOORIYAH হলুদ, ধনিয়া, মরিচ আর জিরা গুঁড়ার জার, সামনে গোটা মসলা', cut: 'ajwa' },
  { pic: 'all', href: 'shop.html', h: 'আগে খুলে দেখুন, তারপর নিন', p: 'মধু, তেল, গুড়, মসলা: হাতে পেয়ে, দেখে, তারপর টাকা দিন।', go: 'সব পণ্য দেখুন', alt: 'NOORIYAH মরিচ গুঁড়া, কালোজিরা ফুলের মধু, সরিষার তেল, ঝোলা গুড় আর সুন্দরবনের মধু', cut: 'gur' },
];
const CUTS = {
  gur: 'M1218 0C1204 15 1157 60 1136 90C1115 120 1102 151 1090 181C1078 211 1072 241 1064 271C1056 301 1052 332 1045 362C1038 392 1033 422 1024 452C1015 482 1002 513 990 543C978 573 963 603 954 633C945 663 939 694 936 724C933 754 934 784 936 814C938 844 942 875 948 905C954 935 965 965 975 995C985 1025 1004 1071 1010 1086',
  oil: 'M1596 0C1575 15 1505 60 1470 90C1435 120 1409 151 1386 181C1363 211 1345 241 1330 271C1315 301 1304 332 1294 362C1284 392 1276 422 1268 452C1260 482 1253 513 1246 543C1239 573 1234 603 1228 633C1222 663 1216 694 1208 724C1200 754 1193 784 1180 814C1167 844 1153 875 1128 905C1103 935 1070 965 1030 995C990 1025 913 1071 890 1086',
  ajwa: 'M1233 0C1219 15 1172 60 1151 90C1130 120 1115 151 1105 181C1095 211 1091 241 1090 271C1089 301 1090 332 1097 362C1104 392 1118 422 1131 452C1144 482 1166 513 1177 543C1188 573 1196 603 1197 633C1198 663 1189 694 1180 724C1171 754 1150 784 1141 814C1132 844 1125 875 1124 905C1123 935 1129 965 1135 995C1141 1025 1158 1071 1162 1086'
};
const slide = (s, i) => {
  const p = s.slug && bySlug(s.slug);
  const c = CUTS[s.cut];
  return `<li class="slide" role="group" aria-roledescription="স্লাইড" aria-label="${bn(SLIDES.length)}টির ${bn(i + 1)} নম্বর">
      <a class="slide-pic" href="${s.href || `${s.slug}.html`}" tabindex="-1"><picture><source media="(max-width: 47.99rem)" srcset="img/slide-${s.pic}-p.webp" width="840" height="580"><img src="img/slide-${s.pic}-1280.webp" srcset="img/slide-${s.pic}-1280.webp 1280w, img/slide-${s.pic}-2000.webp 2000w" sizes="(max-width: 90rem) 100vw, 1360px" width="1280" height="543" alt="${s.alt}"${i ? ' loading="lazy"' : ' fetchpriority="high"'}></picture></a>
      <svg class="cut-w" viewBox="0 0 2560 1086" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="cut-edge" d="${c}"/><path class="cut-fill" d="${c}L-900 1086L-900 0Z"/></svg>
      <svg class="cut-p" viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true"><path class="cut-edge" d="${i % 2 ? 'M0 34C70 48 130 8 220 14S340 44 400 22' : 'M0 18C60 2 130 40 220 34S330 6 400 24'}"/><path class="cut-fill" d="${i % 2 ? 'M0 34C70 48 130 8 220 14S340 44 400 22' : 'M0 18C60 2 130 40 220 34S330 6 400 24'}V49H0Z"/></svg>
      <div class="slide-copy">
        <h2>${s.h}</h2>
        <p>${s.p}</p>
        <div class="slide-buy">${p ? tagPrice(p) : ''}<a class="btn btn-lime" href="${s.href || `${s.slug}.html`}">${s.go}</a></div>
      </div>
    </li>`;
};
// স্লাইডারের নিচের দুটো ছোট ব্যানার
const PROMOS = [
  { slug: 'sukkari', pic: 'promo-sukkari', h: 'সুক্কারি মুফাত্তাল', p: 'নাস্তা, ইফতার আর মেহমানদারির জন্য', warm: true },
  { slug: 'kalojira-oil', pic: 'promo-kalojira', h: 'কালোজিরা তেল', p: 'খাবারে, মধুর সাথে, চুলে ও ত্বকে' },
];

const home = page({
  file: 'index.html',
  title: 'NOORIYAH | যশোরে খাঁটি মধু, ঘানির সরিষার তেল ও খেজুর গুড়',
  desc: 'যশোরের জামরুলতলার দোকান NOORIYAH। মধু, কাঠের ঘানির সরিষার তেল, খেজুর গুড় ও মসলা। ডেলিভারিতে খুলে দেখে নিন, কথা না মিললে ১০ দিনে বদল বা টাকা ফেরত।',
  head: '<link rel="preload" as="image" href="img/slide-gur-p.webp" media="(max-width: 47.99rem)" fetchpriority="high">\n<link rel="preload" as="image" href="img/slide-gur-1280.webp" imagesrcset="img/slide-gur-1280.webp 1280w, img/slide-gur-2000.webp 2000w" imagesizes="(max-width: 90rem) 100vw, 1360px" media="(min-width: 48rem)" fetchpriority="high">\n',
  ld: [{ '@type': 'WebSite', url: site.url, name: site.name, inLanguage: 'bn' }],
  body: `<section class="slider container" aria-roledescription="স্লাইডার" aria-label="এখনকার আয়োজন" data-slider>
  <h1 class="visually-hidden">NOORIYAH: যশোরের মধু, ঘানির সরিষার তেল, খেজুর গুড় আর মসলা</h1>
  <ul class="track" tabindex="-1">
    ${SLIDES.map(slide).join('\n    ')}
  </ul>
  <button class="arrow arrow-prev" type="button" data-go="-1" aria-label="আগের স্লাইড" hidden>${icon('left')}</button>
  <button class="arrow arrow-next" type="button" data-go="1" aria-label="পরের স্লাইড" hidden>${icon('right')}</button>
  <div class="dots" hidden>
    ${SLIDES.map((s, i) => `<button type="button" data-dot="${i}" aria-label="${bn(i + 1)} নম্বর স্লাইড: ${s.h}"${i ? '' : ' aria-current="true"'}></button>`).join('')}
    <button class="hold" type="button" data-hold aria-label="স্লাইড থামান"><span class="on-play">${icon('pause')}</span><span class="on-hold">${icon('play')}</span></button>
  </div>
</section>

<section class="facts-bar" aria-label="যে চারটা কথা দিই">
  <ul class="container">
    <li>${icon('cash')}<div><b>হাতে পেয়ে টাকা দিন</b><span>ক্যাশ অন ডেলিভারি</span></div></li>
    <li>${icon('truck')}<div><b>যশোর শহরে ${site.deliveryCharge.jashore ? taka(site.deliveryCharge.jashore) : 'ফ্রি ডেলিভারি'}</b><span>সারা দেশে ${bn(site.deliveryCharge.outside)} টাকা</span></div></li>
    <li>${icon('shield')}<div><b>ভেজালে টাকা ফেরত</b><span>ডেলিভারির ১০ দিনের মধ্যে</span></div></li>
    <li>${icon('lab')}<div><b>${bn(tested.length)}টি পণ্য ল্যাবে পরীক্ষিত</b><span>JUST: সরিষার তেল, চার রকম মধু</span></div></li>
  </ul>
</section>

<section class="sec cats-sec" aria-labelledby="cats-h">
  <div class="container">
    <h2 id="cats-h">কী খুঁজছেন?</h2>
    <ul class="cats">
      ${CATPICS.map(([id, pic]) => `<li${WARM.has(id) ? ' data-warm' : ''}><a href="shop.html#${id}"><span class="cpic">${img(`${pic}-s`, '')}</span>${cat(id).name}</a></li>`).join('\n      ')}
      <li><a href="shop.html"><span class="cpic cat-all">${bn(products.length)}টা</span>সব পণ্য</a></li>
    </ul>
  </div>
</section>

<section class="sec best" aria-labelledby="best-h">
  <div class="container">
    <div class="sec-head"><h2 id="best-h">বেশি বিক্রি হচ্ছে</h2><a class="more" href="shop.html">সব দেখুন${icon('right')}</a></div>
    ${cards([...best.map(([slug, size]) => item(bySlug(slug), { size })), `<li class="all-tile"><a href="shop.html"><b>সব ${bn(products.length)}টা পণ্য দেখুন</b>${icon('right')}</a></li>`])}
  </div>
</section>

<section class="promos container" aria-label="আরও দেখুন">
  ${PROMOS.map((x) => `<a class="promo"${x.warm ? ' data-warm' : ''} href="${x.slug}.html"><span class="promo-copy"><b>${x.h}</b><span>${x.p}</span>${tagPrice(bySlug(x.slug))}</span>${img(x.pic, '', 'loading="lazy"')}</a>`).join('\n  ')}
</section>

${row('honey')}

${row('kitchen')}

${row('nuts')}

<section class="assure sec" aria-labelledby="assure-h">
  <div class="container">
    <div class="sec-head"><h2 id="assure-h">কথা না মিললে ১০ দিনে ফেরত</h2><a class="more" href="promise.html">পুরো নিয়ম${icon('right')}</a></div>
    <ul>
      <li>${icon('open')}<div><h3>সামনেই খুলে দেখুন</h3><p>ডেলিভারিকর্মী থাকতেই প্যাকেট খুলুন। ভাঙা, লিক বা ভুল হলে তখনই ফেরত দিন।</p></div></li>
      <li>${icon('shield')}<div><h3>ভেজাল হলে পুরো টাকা</h3><p>দোষ আমাদের হলে সিল ভাঙা থাকলেও ফেরত নিই, কুরিয়ার খরচও আমাদের।</p></div></li>
      <li>${icon('lab')}<div><h3>ল্যাবের কথা শুধু যেটার হয়েছে</h3><p>পরীক্ষিত ${bn(tested.length)}টা পণ্যে চিহ্ন দেওয়া আছে। বাকিগুলোতে ল্যাবের দাবি করি না।</p></div></li>
    </ul>
  </div>
</section>

<section class="reviews sec" aria-labelledby="rev-h">
  <div class="container">
    <h2 id="rev-h">হাতে পেয়ে যা লিখেছেন</h2>
    <div class="quotes">
      ${reviews.map((r) => `<figure><blockquote>${r.text}</blockquote><figcaption><strong>${r.who}</strong>${r.what}</figcaption></figure>`).join('\n      ')}
    </div>
  </div>
</section>`,
});

// ── দোকান ────────────────────────────────────
const shop = page({
  file: 'shop.html',
  title: 'দোকান: মধু, তেল, গুড়, মসলা, বাদাম ও খেজুর | NOORIYAH যশোর',
  desc: `NOORIYAH-এর সব পণ্য এক পেজে: ${categories.map((c) => c.name).join(', ')}। যশোর থেকে সারা দেশে ক্যাশ অন ডেলিভারি।`,
  body: `<div class="container page-head">
  <h1>সব পণ্য</h1>
  <p>ডেলিভারি ${chargeLine}। হাতে পেয়ে টাকা দিন।</p>
</div>
<nav class="catbar" aria-label="ক্যাটাগরি"><div class="container"><div class="tabs">
  ${categories.map((c) => `<a class="tab" href="#${c.id}">${c.name}</a>`).join('\n  ')}
</div></div></nav>
<div class="container">
${categories.map((c, ci) => `<section class="wall-sec" id="${c.id}" aria-labelledby="${c.id}-h">
  <header><h2 id="${c.id}-h">${c.name}</h2><p>${c.line}</p></header>
  ${cards(onShelf(c.id).map((p, i) => item(p, { eager: ci === 0 && i < 4 })))}
</section>`).join('\n')}
</div>`,
});

// ── প্রতিটা পণ্য ───────────────────────────────
const RETURN_QA = ['ভেজাল পেলে কি টাকা ফেরত পাব?', 'ডেলিভারির ১০ দিনের মধ্যে ভেজাল পেলে বা ভিডিওতে যেমন দেখানো হয়েছে তেমন না হলে বদলে দেওয়া হয় বা পুরো টাকা ফেরত দেওয়া হয়।'];
const productPage = (p) => {
  const c = cat(p.cat);
  const file = `${p.slug}.html`;
  const sizes = p.sizes.map((s) => s.label);
  const d = defaultSize(p);
  const report = site.labReports[p.slug];
  const facts = [
    ['কোথা থেকে', p.source],
    ['স্বাদ ও রং', p.taste],
    ['ল্যাব', p.lab ? `যবিপ্রবি (JUST) ল্যাবে পরীক্ষিত।${report ? ` <a href="${report}">রিপোর্ট দেখুন</a>` : ''}` : 'এই পণ্যে আমরা ল্যাব পরীক্ষার দাবি করি না।'],
    ['ব্যবহার', p.use],
    ['রাখার নিয়ম', p.keep],
    ['যা স্বাভাবিক', p.normal],
    ['সাবধান', p.warn],
  ].filter(([, v]) => v);
  const faq = [
    ...p.faq,
    ...(p.lab ? [[`${p.name} কি ল্যাবে পরীক্ষা করা?`, 'হ্যাঁ, যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের (JUST) ল্যাবে পরীক্ষিত।']] : []),
    [`যশোরে ${p.name} কোথায় পাব?`, `যশোর সদরের জামরুলতলার দোকান NOORIYAH-এ। ${site.phone} নম্বরে কল বা WhatsApp করলে সারা দেশে ক্যাশ অন ডেলিভারিতে পাঠাই।`],
    RETURN_QA,
  ];
  const tail = p.lab ? 'JUST ল্যাবে পরীক্ষিত' : sizes.length > 1 || /গ্রাম|লিটার|কেজি/.test(sizes[0]) ? sizes.join(', ') : p.en;
  const others = [...inCat(p.cat).filter((x) => x !== p), ...products.filter((x) => x.cat !== p.cat)].filter((x) => !gone(x)).slice(0, 5);
  const offers = known(p);
  return page({
    file,
    current: 'shop.html',
    title: `${p.name} যশোরে | ${tail} | NOORIYAH`,
    desc: `যশোরে ${p.name} খুঁজছেন? ${p.short}${p.lab ? ' JUST ল্যাবে পরীক্ষিত।' : ''} যশোর থেকে সারা দেশে ক্যাশ অন ডেলিভারি।`,
    ld: [
      {
        '@type': 'Product', name: p.name, alternateName: p.en, description: p.short, category: c.name, url: `${site.url}/${file}`, ...(p.slug === 'olive-oil' ? { brand: { '@type': 'Brand', name: 'Al Jouf' } } : { brand: { '@type': 'Brand', name: 'NOORIYAH' } }),
        image: `${site.url}/img/${picOf(p)}.webp`,
        ...(offers.length ? { offers: offers.map((s) => ({ '@type': 'Offer', name: s.label, price: s.price, priceCurrency: 'BDT', availability: `https://schema.org/${gone(p) || s.out ? 'OutOfStock' : 'InStock'}`, seller: { '@id': `${site.url}/#store` }, url: `${site.url}/${file}` })) } : {}),
      },
      { '@type': 'BreadcrumbList', itemListElement: [['দোকান', 'shop.html'], [c.name, `shop.html#${c.id}`], [p.name, file]].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${site.url}/${u}` })) },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
    body: `<div class="container">
  <nav class="crumbs" aria-label="কোথায় আছেন"><ol><li><a href="shop.html">দোকান</a></li><li><a href="shop.html#${c.id}">${c.name}</a></li><li aria-current="page">${p.name}</li></ol></nav>
  <div class="prod">
    <div class="prod-wall"${WARM.has(p.cat) ? ' data-warm' : ''}>
      <span class="edge" aria-hidden="true"></span>
      <div class="stand">${img(picOf(p), `NOORIYAH ${p.name}`, `id="shot" style="--s:${highOf(p)}" fetchpriority="high"`)}</div>
    </div>
    <div>
      <div class="buy" data-buy="${p.slug}">
        <h1>${p.name}</h1>
        <p class="short">${p.short}</p>${p.lab ? `
        <p class="lab-line">${icon('lab')}যবিপ্রবি (JUST) ল্যাবে পরীক্ষিত</p>` : ''}
        <div class="now" aria-live="polite">${p.stock === false ? '<p class="ask">এখন স্টকে নেই</p>' : tagPrice(p)}</div>
        ${p.stock === false ? `<div class="buy-row"><a class="btn btn-main" href="${esc(wa(`আসসালামু আলাইকুম, ${p.name} আবার এলে জানাবেন।`))}">${waIcon}এলে জানাতে বলুন</a></div>` : `${sizes.length > 1 ? `<fieldset class="sizes"><legend>সাইজ</legend><div class="sizes-in">${p.sizes.map((s, i) => `<label class="size"><input type="radio" name="size" id="size-${i}" value="${s.label}"${s === d ? ' checked' : ''}${s.out ? ' disabled' : ''}><span>${s.label}${s.out ? '<small>স্টকে নেই</small>' : ''}</span></label>`).join('')}</div></fieldset>` : ''}
        <div class="buy-row">
          <span data-qty></span>
          <button class="btn btn-main" type="button" data-put>ব্যাগে রাখুন</button>
          <a class="btn btn-line" data-wa-one href="${esc(wa(`আসসালামু আলাইকুম, ${p.name} (${d.label}) নিতে চাই।`))}">${waIcon}WhatsApp-এ নিন</a>
        </div>
        <p class="said" role="status"></p>`}
        ${gone(p) ? '' : `<p class="ship">${icon('truck')}ডেলিভারি ${chargeLine}</p>
        <p class="open-first">ডেলিভারিকর্মীর সামনেই প্যাকেট খুলে দেখুন। ভাঙা, লিক বা ভুল হলে তখনই ফেরত দিন, কোনো চার্জ লাগবে না।</p>`}
      </div>
      <section class="idcard" aria-labelledby="id-h"><h2 id="id-h">যা জেনে কিনবেন</h2><dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>
      <section class="qa" aria-labelledby="qa-h"><h2 id="qa-h">যে প্রশ্নগুলো আসে</h2><div class="folds">${faq.map((f) => fold(f)).join('')}</div></section>
    </div>
  </div>
</div>
<section class="sec also" aria-labelledby="also-h">
  <div class="container">
    <div class="sec-head"><h2 id="also-h">সাথে নিতে পারেন</h2><a class="more" href="shop.html#${c.id}">সব দেখুন${icon('right')}</a></div>
    ${cards(others.map((x) => item(x)), 'cards rail')}
  </div>
</section>`,
    bar: gone(p) ? '' : `<div class="buybar"><p data-bb>${tagPrice(p)}</p><button class="btn btn-main" type="button" data-put>ব্যাগে রাখুন</button></div>`,
    order: false,
  });
};

// ── ব্যাগ ────────────────────────────────────
const AREA = [['যশোর শহরের বাইরে', site.deliveryCharge.outside], ['যশোর শহরে', site.deliveryCharge.jashore]];
const PAY = ['ক্যাশ অন ডেলিভারি', 'bKash', 'Nagad'];
const bag = page({
  file: 'bag.html',
  title: 'আপনার ব্যাগ | NOORIYAH',
  desc: 'ব্যাগের পণ্য দেখে নাম, ফোন আর ঠিকানা দিন, অর্ডার চলে যাবে NOORIYAH-এর WhatsApp-এ।',
  order: false,
  head: '<meta name="robots" content="noindex">\n',
  body: `<div class="container" id="bag">
  <div class="page-head"><h1>আপনার ব্যাগ</h1></div>
  <div class="empty" id="empty">
    <p>ব্যাগ এখনো খালি। তাক থেকে কিছু নিয়ে আসুন।</p>
    <a class="btn btn-main" href="shop.html">দোকানে যান</a>
  </div>
  <div class="bag" id="full" hidden>
    <div>
      <ul class="lines" id="lines"></ul>
    </div>
    <form class="checkout" id="order" novalidate>
      <h2>কোথায় পাঠাব?</h2>
      <div class="field"><label for="name">নাম</label><input id="name" name="name" autocomplete="name" required aria-describedby="name-err"><p class="err" id="name-err" role="alert"></p></div>
      <div class="field"><label for="phone">মোবাইল নম্বর</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required aria-describedby="phone-err"><p class="err" id="phone-err" role="alert"></p></div>
      <div class="field"><label for="address">পুরো ঠিকানা</label><textarea id="address" name="address" autocomplete="street-address" required aria-describedby="address-err" placeholder="জেলা, থানা, রাস্তা বা গ্রাম, বাসা"></textarea><p class="err" id="address-err" role="alert"></p></div>
      <fieldset class="sizes"><legend>ডেলিভারি কোথায়</legend><div class="sizes-in two-up">${AREA.map(([x, n], i) => `<label class="size"><input type="radio" name="area" id="area-${i}" value="${x}" data-charge="${n}"${i ? '' : ' checked'}><span>${x}<small>${free(n)}</small></span></label>`).join('')}</div></fieldset>
      <fieldset class="sizes"><legend>কীভাবে দাম দেবেন</legend><div class="sizes-in">${PAY.map((x, i) => `<label class="size"><input type="radio" name="pay" id="pay-${i}" value="${x}"${i ? '' : ' checked'}><span>${x}</span></label>`).join('')}</div></fieldset>
      <div class="field"><label for="note">কিছু বলার থাকলে</label><input id="note" name="note" autocomplete="off"></div>
      <div class="totals">
      <p class="total sub"><span>পণ্যের দাম</span><span id="sum"></span></p>
      <p class="note" id="open-note" hidden><span id="open-n"></span>টি পণ্যের দাম এখানে যোগ হয়নি। অর্ডার নিশ্চিত করার আগে জানিয়ে দেব।</p>
<p class="total sub"><span>ডেলিভারি, <span id="where"></span></span><span id="ship"></span></p>
      <p class="total"><span>মোট</span><span id="all"></span></p>
      </div>
      <a class="btn btn-main" id="send" href="${WA}" target="_blank" rel="noopener">${waIcon}WhatsApp-এ অর্ডার পাঠান</a>
      <button class="btn btn-line" id="copy" type="button">লেখাটা কপি করুন</button>
      <p class="said" id="sent" role="status"></p>
      <div class="field"><textarea id="plain" name="plain" readonly hidden aria-label="অর্ডারের লেখা"></textarea></div>
      <p class="note">এই ফর্ম কোথাও জমা হয় না। আপনি WhatsApp-এ Send চাপলে তবেই আমরা পাই। আমরা কখনো PIN বা OTP চাই না।</p>
    </form>
  </div>
</div>`,
});

// ── যাচাই ও ফেরত ───────────────────────────────
const verify = page({
  file: 'promise.html',
  title: 'যাচাই করবেন যেভাবে, না মিললে ফেরত | NOORIYAH',
  desc: 'ডেলিভারির সময় কী দেখে নেবেন, কোন পণ্যের ল্যাব পরীক্ষা হয়েছে, কোনটা স্বাভাবিক আর কোনটা ত্রুটি, আর কতদিনের মধ্যে ফেরত পাবেন।',
  ld: [{ '@type': 'FAQPage', mainEntity: normal.map(([q, a, b]) => ({ '@type': 'Question', name: `${q}, এটা কি ভেজাল?`, acceptedAnswer: { '@type': 'Answer', text: `না, স্বাভাবিক। ${a} ${b}` } })) }],
  body: `<div class="container page-head"><h1>যাচাই করে নিন</h1><p>আমাদের কথা বিশ্বাস করতে হবে না। হাতে নিয়ে নিজে মিলিয়ে দেখুন, না মিললে ফেরত দিন।</p></div>
<section class="container" aria-labelledby="steps-h">
  <h2 class="visually-hidden" id="steps-h">প্যাকেট এলে চারটা কাজ</h2>
  <ol class="steps">
    <li><b>সামনেই খুলুন</b>ডেলিভারিকর্মীর সামনে প্যাকেট খুলে দেখা আপনার অধিকার।</li>
    <li><b>মিলিয়ে দেখুন</b>পণ্য, পরিমাণ, সিল আর বোতল বা জার ঠিক আছে কি না।</li>
    <li><b>ভিডিও রাখুন</b>খোলার ছোট একটা ভিডিও থাকলে যেকোনো অভিযোগ দ্রুত মেটে।</li>
    <li><b>না মিললে ফেরত</b>ভাঙা, লিক বা ভুল হলে তখনই ফেরত দিন, কোনো চার্জ নেই।</li>
  </ol>
</section>
<section class="sec" aria-labelledby="lab-h"><div class="container lab-in">
  <div class="lab-copy"><h2 id="lab-h">ল্যাবে পরীক্ষিত পাঁচটা</h2><p>পরীক্ষা হয়েছে যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ল্যাবে। ল্যাবের কথা শুধু এই পাঁচ পণ্যের জন্য, বাকিগুলোর জন্য নয়।</p></div>
  <ul class="tested">${tested.map(labItem).join('')}</ul>
</div></section>
<section class="sec tint" aria-labelledby="normal-h"><div class="container normal-in">
  <header><h2 id="normal-h">এগুলো স্বাভাবিক</h2><p>শুধু এই কারণে ফেরত হয় না, কারণ এতে পণ্যের দোষ নেই।</p></header>
  <div class="folds">${normal.map((n, i) => fold(n, i === 0)).join('')}</div>
</div></section>
<section class="promise sec" aria-labelledby="promise-h"><div class="container">
  <div class="promise-head"><h2 id="promise-h">আর এগুলো হলে ফেরত</h2><p>উপযুক্ত কারণ মানে স্পষ্ট ছবি বা ভিডিও, আমাদের বিবরণের সাথে অমিল, অথবা ল্যাব রিপোর্টের মতো প্রমাণ।</p></div>
  ${promiseTable}
  <div class="acts"><p>দোষ আমাদের হলে কুরিয়ার খরচও আমাদের।</p><a class="btn btn-line" href="returns.html">পুরো নিয়মটা পড়ুন</a></div>
</div></section>`,
});

// ── আমাদের কথা ────────────────────────────────
const about = page({
  file: 'about.html',
  title: 'আমাদের কথা: জামরুলতলার দোকান | NOORIYAH যশোর',
  desc: 'NOORIYAH যশোরের জামরুলতলার একটা খাদ্যপণ্যের দোকান। কোনটা আমরা নিজেদের তত্ত্বাবধানে তৈরি করি, কোনটা কিনে আনি, সোজাসুজি লেখা আছে।',
  body: `<div class="container page-head about-in">
  <div>
    <h1>জামরুলতলার দোকান, সারা দেশের জন্য খোলা</h1>
    <p>NOORIYAH যশোরের একটা খাদ্যপণ্যের ব্র্যান্ড। মধু, ঘানির সরিষার তেল, খেজুরের গুড়, খেজুর, বাদাম, বীজ আর মসলা রাখি। ছবিটা আমাদের নিজেদের দোকানের।</p>
    <p>একটা কথা মেনে চলি: পণ্যের পেজে যা জানি তা-ই লিখি, যা জানি না তা দাবি করি না।</p>
  </div>
  <figure>${img('shelves', 'NOORIYAH-এর দোকানের তাক: উপরে ৫ লিটারের সরিষার তেল, তার নিচে মরিচ ও হলুদ গুঁড়ার বয়াম')}</figure>
</div>
<section class="sec tint" aria-labelledby="who-h"><div class="container">
  <h2 id="who-h">কোনটা কীভাবে আসে</h2>
  <table>
    <thead><tr><th scope="col">পণ্য</th><th scope="col">কীভাবে</th></tr></thead>
    <tbody>
      <tr><th scope="row">খেজুরের গুড়</th><td>যশোরের রস। ২০২৬ সালের শীত থেকে নিজেরাই বানাই: সংগ্রহ, জ্বাল আর প্যাকিং আমাদের তদারকিতে।</td></tr>
      <tr><th scope="row">সরিষার তেল</th><td>১০০% দেশি সরিষা, কাঠের ঘানিতে ভাঙানো, শুধু প্রথম চাপ।</td></tr>
      <tr><th scope="row">হলুদ গুঁড়া</th><td>বাছাই করা হলুদ কিনে নিজেরা পরিষ্কার, গুঁড়া আর প্যাক করি।</td></tr>
      <tr><th scope="row">মরিচের গুঁড়া</th><td>আগে বোটা ছাড়ানো, তারপর গুঁড়া।</td></tr>
      <tr><th scope="row">মধু</th><td>লিচু, সরিষা, কালোজিরা ফুলের মৌসুমে, গ্রামের মৌচাক আর সুন্দরবন থেকে সংগ্রহ।</td></tr>
      <tr><th scope="row">অলিভ অয়েল</th><td>সৌদি আরবের আল-জাওফ অঞ্চলের, আমদানি করা। আমাদের তৈরি নয়।</td></tr>
    </tbody>
  </table>
</div></section>`,
});

const contact = page({
  file: 'contact.html',
  title: 'যোগাযোগ: ফোন, WhatsApp, ঠিকানা | NOORIYAH যশোর',
  desc: `NOORIYAH, ${site.address}। ফোন ও WhatsApp ${site.phone}, কল ${site.callHours}।`,
  body: `<div class="container page-head"><h1>একটা মেসেজ দিলেই হবে</h1><p>অর্ডার, অভিযোগ বা শুধু একটা প্রশ্ন, সবই এক নম্বরে। অভিযোগ হলে অর্ডারের তারিখ আর পণ্যের একটা ছবি বা ভিডিও সাথে দিন, ২৪ ঘণ্টার মধ্যে সিদ্ধান্ত জানাই।</p></div>
<section class="container" aria-label="যোগাযোগের ঠিকানা"><dl class="facts">
  <div><dt>ফোন ও WhatsApp</dt><dd><a href="tel:${site.phoneIntl}">${site.phone}</a>, ${site.callHours}</dd></div>
  <div><dt>ঠিকানা</dt><dd>${site.address}, <a href="${site.map}">ম্যাপে দেখুন</a></dd></div>
  <div><dt>ই-মেইল</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd></div>
  <div><dt>Facebook</dt><dd><a href="${site.facebook}">facebook.com/thenooriyah</a></dd></div>
</dl></section>`,
});

const textPage = (file, h1, title, desc, html) => page({ file, title: `${title} | NOORIYAH`, desc, body: `<div class="container page-head"><h1>${h1}</h1></div>\n<div class="container"><div class="text">${html}</div></div>` });

const pages = [
  home, shop, ...products.map(productPage), bag, verify, about, contact,
  textPage('returns.html', 'ফেরত ও রিফান্ড', 'ফেরত ও রিফান্ডের নিয়ম', 'কখন পণ্য ফেরত নিই, কতদিনের মধ্যে জানাতে হবে, কুরিয়ার খরচ কে দেবে আর টাকা কবে পাবেন।', policy.returns),
  textPage('terms.html', 'শর্তাবলী', 'শর্তাবলী', 'NOORIYAH থেকে অর্ডার, দাম, পেমেন্ট, ডেলিভারি আর বাতিলের শর্ত।', policy.terms),
  textPage('privacy.html', 'গোপনীয়তা', 'গোপনীয়তার নীতি', 'NOORIYAH আপনার কী তথ্য নেয়, কেন নেয় আর কাদের সাথে শেয়ার করে।', policy.privacy),
  page({ file: '404.html', title: 'পেজটা পেলাম না | NOORIYAH', desc: 'এই ঠিকানায় কোনো পেজ নেই।', head: '<meta name="robots" content="noindex">\n', body: '<div class="container page-head"><h1>এই তাকটা খালি</h1><p>যে পেজ খুঁজছেন সেটা নেই বা সরানো হয়েছে। দোকানে গিয়ে খুঁজে দেখুন।</p></div><div class="container empty"><a class="btn btn-main" href="shop.html">দোকানে যান</a></div>' }),
];

// ── লেখা ─────────────────────────────────────
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(src, 'img'), join(out, 'img'), { recursive: true });
cpSync(join(src, 'fonts'), join(out, 'fonts'), { recursive: true });
cpSync(join(src, 'app.js'), join(out, 'app.js'));
const css = readFileSync(join(src, 'site.css'), 'utf8').replace(/@import url\("\.\/([\w-]+\.css)"\);\n/g, (_, f) => readFileSync(join(src, f), 'utf8'));
writeFileSync(join(out, 'site.css'), css);
writeFileSync(join(out, 'products.js'), `// build.mjs থেকে তৈরি, হাতে বদলাবেন না। দাম বদলান src/data.mjs-এ।\nwindow.NR = ${JSON.stringify({
  wa: WA,
  icons: Object.fromEntries(['plus', 'minus', 'trash'].map((k) => [k, ICONS[k]])),
  products: Object.fromEntries(products.map((p) => [p.slug, {
    n: p.name, en: p.en, f: p.find, cn: cat(p.cat).name, img: picOf(p), stock: p.stock,
    sizes: p.sizes.map((s) => ({ l: s.label, p: s.price, ...(s.was ? { w: s.was } : {}), ...(s.out || gone(p) ? { out: true } : {}), img: picOf(p, s), h: highOf(p, s) })),
  }])),
}, null, 1)};\n`);
pages.forEach((p) => writeFileSync(join(out, p.file), p.html));
const indexed = pages.filter((p) => !p.html.includes('content="noindex"'));
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexed.map((p) => `  <url><loc>${site.url}/${p.file === 'index.html' ? '' : p.file}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);

// ── পরীক্ষা: ভাঙা লিংক, হারানো ছবি, ফাঁকা বন্ধনী ────────
const bad = [];
const ids = Object.fromEntries(pages.map((p) => [p.file, new Set([...p.html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]));
for (const p of pages) {
  const seen = [...p.html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  seen.filter((x, i) => seen.indexOf(x) !== i).forEach((x) => bad.push(`${p.file}: একই id দুইবার: ${x}`));
  for (const [, u] of p.html.matchAll(/ (?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|tel:|mailto:)/.test(u)) continue;
    const [f, h] = u.split('#');
    if (f && !existsSync(join(out, f))) bad.push(`${p.file}: নেই: ${u}`);
    else if (h && !ids[f || p.file]?.has(h)) bad.push(`${p.file}: জায়গা নেই: ${u}`);
  }
  for (const [, list] of p.html.matchAll(/srcset="([^"]+)"/g)) for (const u of list.split(',').map((x) => x.trim().split(' ')[0])) if (!existsSync(join(out, u))) bad.push(`${p.file}: ছবি নেই: ${u}`);
  if (/\[[ঀ-৿]/.test(p.html.replace(/<script[\s\S]*?<\/script>/g, ''))) bad.push(`${p.file}: ফাঁকা [বন্ধনী] রয়ে গেছে`);
  if (/undefined|\bNaN\b/.test(p.html)) bad.push(`${p.file}: undefined`);
}
for (const p of products) for (const s of p.sizes) for (const x of ['', '-s']) if (!existsSync(join(out, 'img', `${picOf(p, s)}${x}.webp`))) bad.push(`${p.slug}: ছবি নেই: ${picOf(p, s)}${x}.webp`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`${pages.length}টা পেজ তৈরি, ${readdirSync(join(out, 'img')).length}টা ছবি, লিংক ঠিক আছে।`);
const noPrice = products.filter((p) => !p.range && !known(p).length && p.stock !== false).map((p) => p.name);
if (noPrice.length) console.log(`দাম বসানো বাকি (${noPrice.length}): ${noPrice.join(', ')}`);
