import { html, raw, jsonScript } from '../util.js';
import { UPAZILAS, MAP } from '../data/places.js';
import { CATEGORIES } from '../data/catalog.js';

export const icon = (c, name, cls = '') => html`<svg class="i ${cls}" aria-hidden="true"><use href="${c.asset('/icons.svg')}#${name}"/></svg>`;

// Drawn last, so its long name is never cut by the wider neighbours on both sides.
const SHAPES = [...MAP.upazilas].sort((a, b) => (a.id === 'jhikargachha') - (b.id === 'jhikargachha'));

/** The Jashore district map: every upazila is a link and shows how many ads it holds now. */
export function districtMap(c, { counts = {}, active, href = (id) => `/search?upazila=${id}`, id = 'map' } = {}) {
  const max = Math.max(0, ...Object.values(counts));
  const step = (n) => (!n ? 0 : Math.min(4, 1 + Math.floor((n / max) * 3.999)));
  return html`<svg class="map" viewBox="0 0 ${MAP.w} ${MAP.h}" role="group" aria-label="${c.L('যশোর জেলার মানচিত্র: প্রতি উপজেলায় কয়টি বিজ্ঞাপন', 'Map of Jashore district: number of ads in each upazila')}">
    ${SHAPES.map((m) => { const u = UPAZILAS.find((x) => x.id === m.id), n = counts[m.id] ?? 0; return html`<a href="${href(m.id)}" class="map-a q${step(n)}" ${active === m.id ? raw('aria-current="true"') : ''}>
      <use href="${c.asset('/map.svg')}#${m.id}"/>
      <text x="${m.lx}" y="${m.ly + (n ? -4 : 6)}" class="map-name">${c.t(u.short)}</text>${n ? html`<text x="${m.lx}" y="${m.ly + 26}" class="map-n">${c.n(n)}</text>` : ''}
    </a>`; })}
  </svg>`;
}

export const logo = (c) => html`<svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><use href="${c.asset('/logo.svg')}#mark"/></svg><span class="wordmark">${c.t(c.config.siteName)}</span>`;

const badge = (c, n, key) => html`<span class="badge" data-badge="${key}" ${n ? '' : raw('hidden')}>${c.n(n > 99 ? 99 : n)}</span>`;

export function searchBox(c, { q = '', upazila = '', id = 'q', hidden = [] } = {}) {
  const place = UPAZILAS.find((u) => u.id === upazila);
  return html`<form class="searchbox" action="/search" role="search" data-suggest>
    ${icon(c, 'magnifying-glass')}
    <input id="${id}" name="q" type="search" value="${q}" maxlength="80" autocomplete="off" enterkeyhint="search" placeholder="${c.L('বাইক, ফ্ল্যাট, জমি, ফোন', 'Bike, flat, land, phone')}" aria-label="${c.L('কী খুঁজছেন', 'What are you looking for')}">
    <button type="button" class="placebtn" data-open="places" aria-haspopup="dialog">${icon(c, 'map-pin')}<span>${place ? c.t(place.short) : c.L('সারা যশোর', 'All Jashore')}</span></button>
    ${upazila ? html`<input type="hidden" name="upazila" value="${upazila}">` : ''}${hidden.map(([k, v]) => html`<input type="hidden" name="${k}" value="${v}">`)}
    <button class="searchgo" type="submit" aria-label="${c.L('খুঁজুন', 'Search')}">${icon(c, 'magnifying-glass')}<span>${c.L('খুঁজুন', 'Search')}</span></button>
    <div class="suggest" role="listbox" hidden></div>
  </form>`;
}

const tab = (c, href, ic, label, on, extra = '') => html`<a href="${href}" class="tab" ${on ? raw('aria-current="page"') : ''}><span class="tab-i">${icon(c, on ? `${ic}-fill` : ic)}${extra}</span><span>${label}</span></a>`;

export function page(c, { title, desc, body, cls = '', scripts = [], og, canonical, noindex, ld, bar = true, tabs = true, foot = true, search, hero = false }) {
  const { L, user, path } = c, name = c.t(c.config.siteName);
  const full = title ? `${title} | ${name}` : `${name}: ${L('যশোরের সব বেচাকেনা এক জায়গায়', 'buy and sell anything in Jashore')}`;
  const about = desc ?? L('যশোরে ফ্ল্যাট, জমি, বাইক, মোবাইল, আসবাব, গরু-ছাগলসহ সবকিছু কিনুন ও বিক্রি করুন। বিজ্ঞাপন দেওয়া ফ্রি।', 'Buy and sell flats, land, bikes, phones, furniture, livestock and everything else in Jashore. Posting is free.');
  const url = c.config.siteUrl + (canonical ?? path);
  const unread = c.unread ?? { chat: 0, notes: 0 };
  const notice = c.settings.get(`notice_${c.lang}`);
  return html`<!doctype html>
<html lang="${c.lang}" ${c.theme ? html`data-theme="${c.theme}"` : ''}>
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${full}</title><meta name="description" content="${about}">
${noindex ? html`<meta name="robots" content="noindex">` : html`<link rel="canonical" href="${url}">`}
<meta property="og:site_name" content="${name}"><meta property="og:title" content="${title ?? full}"><meta property="og:description" content="${about}"><meta property="og:url" content="${url}"><meta property="og:type" content="website">
<meta property="og:image" content="${c.config.siteUrl}${og ?? '/icons/share.png'}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#152054"><meta name="color-scheme" content="${c.theme || 'light dark'}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icons/apple.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="${c.lang === 'bn' ? '/fonts/anek-bengali.woff2' : '/fonts/anek-latin.woff2'}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${c.asset('/app.css')}">
<script type="module" src="${c.asset('/js/app.js')}"></script>${scripts.map((s) => html`<script type="module" src="${c.asset(`/js/${s}.js`)}"></script>`)}
${ld ? html`<script type="application/ld+json">${jsonScript(ld)}</script>` : ''}
</head>
<body class="${cls}${tabs ? '' : ' no-tabs'}" data-user="${user?.id ?? ''}">
<a class="skip" href="#main">${L('মূল অংশে যান', 'Skip to content')}</a>
${notice ? html`<p class="notice" role="status">${notice}</p>` : ''}
${bar ? html`<header class="bar${hero ? ' bar-hero' : ''}"><div class="wrap bar-in">
  <a class="brand" href="/" aria-label="${name}, ${L('হোম', 'home')}">${logo(c)}</a>
  ${searchBox(c, { ...search, id: 'q-bar' })}
  <nav class="bar-nav" aria-label="${L('অ্যাকাউন্ট', 'Account')}">
    <a class="barlink lang" href="/lang/${c.lang === 'bn' ? 'en' : 'bn'}?next=${encodeURIComponent(c.fullPath)}" hreflang="${c.lang === 'bn' ? 'en' : 'bn'}" lang="${c.lang === 'bn' ? 'en' : 'bn'}">${c.lang === 'bn' ? 'English' : 'বাংলা'}</a>
    <a class="barlink wide" href="/me/saved" aria-label="${L('পছন্দের তালিকা', 'Saved ads')}">${icon(c, 'heart')}</a>
    <a class="barlink wide" href="/chat" aria-label="${L('মেসেজ', 'Messages')}">${icon(c, 'chat-circle-dots')}${badge(c, unread.chat, 'chat')}</a>
    <a class="barlink" href="/notifications" aria-label="${L('নোটিফিকেশন', 'Notifications')}">${icon(c, 'bell')}${badge(c, unread.notes, 'notes')}</a>
    <a class="barlink wide account" href="${user ? '/me' : '/login'}">${user?.avatar ? html`<img src="${c.photo(user.avatar)}" alt="" width="28" height="28">` : icon(c, 'user-circle')}<span>${user ? L('আমার পাতা', 'My page') : L('সাইন ইন', 'Sign in')}</span></a>
    <a class="btn btn-go wide" href="/post">${icon(c, 'plus')}${L('বিজ্ঞাপন দিন', 'Post an ad')}</a>
  </nav></div></header>` : ''}
<main id="main">${body}</main>
${foot ? footer(c) : ''}
${tabs ? html`<nav class="tabbar" aria-label="${L('প্রধান মেনু', 'Main menu')}">
  ${tab(c, '/', 'house', L('হোম', 'Home'), path === '/')}
  ${tab(c, '/search', 'magnifying-glass', L('খুঁজুন', 'Browse'), path === '/search')}
  <a class="tab tab-post" href="/post"><span class="tab-i">${icon(c, 'plus')}</span><span>${L('বিজ্ঞাপন', 'Sell')}</span></a>
  ${tab(c, '/chat', 'chat-circle-dots', L('মেসেজ', 'Chat'), path.startsWith('/chat'), badge(c, unread.chat, 'chat'))}
  ${tab(c, user ? '/me' : '/login', 'user-circle', user ? L('আমার', 'Me') : L('সাইন ইন', 'Sign in'), path.startsWith('/me') || path === '/login')}
</nav>` : ''}
${placesDialog(c, search?.upazila)}
<div class="toasts" role="status" aria-live="polite"></div>
</body></html>`;
}

function placesDialog(c, active) {
  const cur = new URLSearchParams(c.fullPath.split('?')[1] ?? ''); cur.delete('page');
  const href = (id) => { const p = new URLSearchParams(c.path === '/search' ? cur : ''); if (id) p.set('upazila', id); else p.delete('upazila'); const s = p.toString(); return s ? `/search?${s}` : '/search'; };
  return html`<dialog id="places" class="sheet" aria-labelledby="places-h">
    <div class="sheet-head"><h2 id="places-h">${c.L('কোন এলাকায়?', 'Which area?')}</h2><button type="button" class="iconbtn" data-close aria-label="${c.L('বন্ধ করুন', 'Close')}">${icon(c, 'x')}</button></div>
    <div class="places-map">${districtMap(c, { counts: c.counts.upazila, active, href })}</div>
    <a class="btn btn-line full" href="${href('')}">${c.L('সারা যশোর জেলা', 'All of Jashore')}</a>
  </dialog>`;
}

function footer(c) {
  const { L } = c;
  const phone = c.settings.get('contact_phone'), mail = c.settings.get('contact_email') || c.config.contactEmail;
  return html`<footer class="foot"><div class="wrap">
    <div class="foot-cta"><h2>${L('ঘরে পড়ে আছে? বিক্রি করে দিন।', 'Not using it? Sell it.')}</h2>
      <ol class="steps"><li>${L('ছবি তুলুন', 'Take a photo')}</li><li>${L('দাম লিখুন', 'Write a price')}</li><li>${L('ক্রেতার ফোন ধরুন', 'Answer the buyer')}</li></ol>
      <a class="btn btn-go btn-lg" href="/post">${icon(c, 'plus')}${L('ফ্রি বিজ্ঞাপন দিন', 'Post a free ad')}</a></div>
    <div class="foot-links">
      <nav aria-label="${L('কী কিনবেন', 'What to buy')}"><h3>${L('কী কিনবেন', 'What to buy')}</h3><ul class="cols">${CATEGORIES.map((k) => html`<li><a href="/search?cat=${k.id}">${c.t(k.name)}</a></li>`)}</ul></nav>
      <nav aria-label="${L('এলাকা', 'Areas')}"><h3>${L('কোথায়', 'Where')}</h3><ul class="cols">${UPAZILAS.map((u) => html`<li><a href="/search?upazila=${u.id}">${c.t(u.short)}</a></li>`)}</ul></nav>
      <nav aria-label="${L('সাহায্য', 'Help')}"><h3>${L('সাহায্য', 'Help')}</h3><ul><li><a href="/safety">${L('নিরাপদে কেনাবেচা', 'Trade safely')}</a></li><li><a href="/rules">${L('বিজ্ঞাপনের নিয়ম', 'Posting rules')}</a></li><li><a href="/privacy">${L('গোপনীয়তা', 'Privacy')}</a></li><li><a href="/about">${L('আমাদের কথা', 'About')}</a></li>
        ${phone ? html`<li><a href="tel:${phone}">${c.n(phone)}</a></li>` : ''}${mail ? html`<li><a href="mailto:${mail}">${mail}</a></li>` : ''}</ul></nav>
    </div>
    <div class="foot-end"><a class="brand" href="/">${logo(c)}</a>
      <div class="foot-tools"><button type="button" class="link" data-theme-toggle>${icon(c, 'moon')}<span>${L('রং বদলান', 'Light or dark')}</span></button><button type="button" class="link" data-install hidden>${icon(c, 'download-simple')}<span>${L('ফোনে অ্যাপ বসান', 'Install the app')}</span></button></div>
      <p class="fine">${L('মানচিত্রের তথ্য:', 'Map data:')} geoBoundaries, BBS (CC BY 3.0 IGO)</p></div>
  </div></footer>`;
}

export const empty = (c, { ic, title, text, href, action, main = false }) => html`<div class="empty">${icon(c, ic)}${main ? html`<h1>${title}</h1>` : html`<h2>${title}</h2>`}<p>${text}</p>${href ? html`<a class="btn btn-go" href="${href}">${action}</a>` : ''}</div>`;
export const field = (c, { id, label, hint, error, control, optional }) => html`<div class="field${error ? ' bad' : ''}" data-field="${id}"><label for="${id}">${label}${optional ? html` <span class="opt">${c.L('ঐচ্ছিক', 'optional')}</span>` : ''}</label>${control}<p class="hint" id="${id}-h">${error ? c.t(error) : hint ?? ''}</p></div>`;
