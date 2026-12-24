import { html, raw, shortMoney, groupBd, toBn, timeAgo, slugify } from '../util.js';
import { getSub, KINDS, UNITS, PRICE_TYPES, CONDITIONS } from '../data/catalog.js';
import { getUpazila } from '../data/places.js';
import { icon } from './layout.js';

export const adUrl = (l) => `/ad/${l.id}${slugify(l.title) ? '-' + slugify(l.title) : ''}`;
export const unitText = (c, l) => (l.price_type === 'ask' || l.price_type === 'free' ? '' : c.t(UNITS[l.unit] ?? UNITS.total));
export function priceText(c, l, full = false) {
  if (l.price_type === 'free') return c.t(PRICE_TYPES.free);
  if (l.price === null) return c.t(PRICE_TYPES.ask);
  return '৳' + (full ? c.n(groupBd(l.price)) : shortMoney(l.price, c.lang));
}
/** 1250000 -> '১২ লাখ ৫০ হাজার টাকা' */
export function moneyWords(c, n) {
  if (!n || n < 1000) return '';
  const parts = [], take = (size, bn, en) => { const q = Math.floor(n / size); if (q) { parts.push(c.lang === 'bn' ? `${toBn(groupBd(q))} ${bn}` : `${groupBd(q)} ${en}`); n %= size; } };
  take(1e7, 'কোটি', 'crore'); take(1e5, 'লাখ', 'lakh'); take(1e3, 'হাজার', 'thousand'); if (n) parts.push(c.n(n));
  return `${parts.join(' ')} ${c.L('টাকা', 'taka')}`;
}
export function attrText(c, f, v) {
  if (f.type === 'select') { const o = f.options.find((x) => x.v === v); return o ? c.n(c.t(o.label)) : ''; }
  if (f.type === 'number') return `${f.plain ? c.n(v) : c.n(groupBd(v))}${f.unit ? ' ' + c.t(f.unit) : ''}`;
  return String(v);
}
export const placeText = (c, l) => { const u = getUpazila(l.upazila); return l.area ? `${l.area}, ${c.t(u.short)}` : c.t(u.name); };

function facts(c, l) {
  const s = getSub(l.sub); if (!s) return [];
  const a = JSON.parse(l.attrs), out = [];
  for (const f of s.fields) if (f.card && a[f.id] !== undefined) out.push(Array.isArray(f.card) ? `${attrText(c, f, a[f.id])} ${c.t(f.card)}` : attrText(c, f, a[f.id]));
  return out.slice(0, 3);
}

export function card(c, l, { eager = false } = {}) {
  const s = getSub(l.sub), fav = c.favs?.has(l.id), f = facts(c, l), now = Date.now() / 1000;
  return html`<article class="card" data-id="${l.id}">
    <a class="card-a" href="${adUrl(l)}">
      <div class="card-pic">${l.photo ? html`<img src="${c.photo(l.photo)}" alt="" width="520" height="390" ${eager ? raw('fetchpriority="high"') : raw('loading="lazy"')} decoding="async">` : icon(c, `${s?.icon ?? s?.cat.icon ?? 'storefront'}-duo`, 'i-xl')}
        ${l.status === 'sold' ? html`<span class="tag tag-sold">${c.L('বিক্রি হয়ে গেছে', 'Sold')}</span>` : l.featured_until > now ? html`<span class="tag tag-star">${icon(c, 'star-fill')}${c.L('ফিচার্ড', 'Featured')}</span>` : l.kind !== 'sell' && l.kind !== 'offer' ? html`<span class="tag">${c.t(KINDS[l.kind].label)}</span>` : l.cond === 'new' ? html`<span class="tag">${c.t(CONDITIONS.new)}</span>` : ''}
      </div>
      <p class="card-price">${priceText(c, l)}${unitText(c, l) ? html` <small>${unitText(c, l)}</small>` : ''}${l.old_price ? html` <s>${c.n(groupBd(l.old_price))}</s>` : ''}</p>
      <h3 class="card-title">${l.title}</h3>
      ${f.length ? html`<ul class="card-facts">${f.map((x) => html`<li>${x}</li>`)}</ul>` : ''}
      <p class="card-meta"><span>${placeText(c, l)}</span><time datetime="${new Date(l.bumped_at * 1000).toISOString()}">${timeAgo(l.bumped_at, c.lang)}</time></p>
    </a>
    <button type="button" class="fav" data-fav="${l.id}" aria-pressed="${fav ? 'true' : 'false'}" aria-label="${c.L('পছন্দে রাখুন', 'Save')}: ${l.title}">${icon(c, 'heart', 'off')}${icon(c, 'heart-fill', 'on')}</button>
  </article>`;
}
export const grid = (c, rows, o = {}) => html`<div class="grid ${o.cls ?? ''}" ${o.id ? html`id="${o.id}"` : ''}>${rows.map((l, i) => card(c, l, { eager: i < (o.eager ?? 0) }))}</div>`;
