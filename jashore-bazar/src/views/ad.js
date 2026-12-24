import { html, raw, timeAgo, formatDate, groupBd } from '../util.js';
import { getSub, KINDS, CONDITIONS, PRICE_TYPES } from '../data/catalog.js';
import { getUpazila } from '../data/places.js';
import { page, icon, field } from './layout.js';
import { adUrl, priceText, unitText, moneyWords, attrText, placeText, grid } from './cards.js';

/** A round number a little under the price, as an example in the offer box: 325000 gives 300000. */
const askLess = (p) => { const step = 10 ** Math.max(0, String(p).length - 2); return Math.floor((p * 0.95) / step) * step || p; };
export const REPORT_REASONS = { fraud: ['প্রতারণা বা ভুয়া মনে হচ্ছে', 'Looks like fraud'], sold: ['আগেই বিক্রি হয়ে গেছে', 'Already sold'], wrong: ['ভুল দাম, ছবি বা ক্যাটাগরি', 'Wrong price, photo or category'], banned: ['নিষিদ্ধ জিনিস', 'Forbidden item'], rude: ['আপত্তিকর লেখা বা ছবি', 'Offensive text or photo'], other: ['অন্য কারণ', 'Something else'] };

export const sellerLine = (c, u) => html`<a class="seller" href="/u/${u.id}">${u.avatar ? html`<img src="${c.photo(u.avatar)}" alt="" width="52" height="52">` : html`<span class="ava" aria-hidden="true">${[...u.name][0]}</span>`}<span><b>${u.name}${u.verified ? html` <span class="ver" title="${c.L('নম্বর যাচাই করা', 'Verified number')}">${icon(c, 'seal-check-fill')}<span class="vh">${c.L('নম্বর যাচাই করা', 'Verified number')}</span></span>` : ''}</b><small>${c.L(`${formatDate(u.created_at, 'bn', { month: 'long', year: 'numeric' })} থেকে আছেন`, `Member since ${formatDate(u.created_at, 'en', { month: 'long', year: 'numeric' })}`)}</small></span>${icon(c, 'caret-right')}</a>`;

export function adView(c, { l, photos, seller, sellerAds, similar, fav, mine }) {
  const { L } = c, s = getSub(l.sub), a = JSON.parse(l.attrs), live = l.status === 'active' && l.expires_at > Date.now() / 1000;
  const words = l.price ? moneyWords(c, l.price) : '';
  const facts = [...(l.cond ? [[L('অবস্থা', 'Condition'), c.t(CONDITIONS[l.cond])]] : []), ...s.fields.filter((f) => a[f.id] !== undefined).map((f) => [c.t(f.label), attrText(c, f, a[f.id])])];
  const share = encodeURIComponent(`${l.title}, ${priceText(c, l)}\n${c.config.siteUrl}/ad/${l.id}`);
  const state = { sold: L('এই জিনিসটি বিক্রি হয়ে গেছে।', 'This has been sold.'), paused: L('বিজ্ঞাপনটি আপাতত বন্ধ আছে।', 'This ad is paused.'), pending: L('বিজ্ঞাপনটি যাচাই হচ্ছে। অনুমোদন পেলেই সবাই দেখতে পাবে।', 'This ad is being checked. It goes live once approved.'), rejected: L('বিজ্ঞাপনটি প্রকাশ করা হয়নি।', 'This ad was not published.') + (l.reason ? ` ${l.reason}` : ''), active: live ? '' : L('বিজ্ঞাপনের মেয়াদ শেষ।', 'This ad has expired.') }[l.status];
  const acts = live && !mine;
  return page(c, { title: `${l.title}, ${priceText(c, l)}`, desc: `${placeText(c, l)}. ${l.descr.slice(0, 150)}`.replace(/\s+/g, ' '), canonical: `/ad/${l.id}`, noindex: !live, cls: `adpage${acts ? ' has-actions' : ''}`, scripts: ['ad'], tabs: !acts, og: photos[0] ? `/og/${photos[0].id}.jpg` : undefined,
    ld: live ? { '@context': 'https://schema.org', '@type': 'Product', name: l.title, description: l.descr.slice(0, 500) || l.title, image: photos.map((p) => c.config.siteUrl + c.photo(p.id, 'l')), category: s.name[1], ...(l.price ? { offers: { '@type': 'Offer', price: l.price, priceCurrency: 'BDT', availability: 'https://schema.org/InStock', itemCondition: l.cond === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition', url: `${c.config.siteUrl}/ad/${l.id}` } } : {}) } : undefined, body: html`
<div class="wrap">
  <nav class="crumbs" aria-label="${L('আপনি এখানে', 'Breadcrumb')}"><ol><li><a href="/">${L('হোম', 'Home')}</a></li><li><a href="/search?cat=${s.cat.id}">${c.t(s.cat.name)}</a></li><li><a href="/search?sub=${s.id}">${c.t(s.name)}</a></li></ol></nav>
  ${state ? html`<p class="banner">${icon(c, l.status === 'sold' ? 'check-circle' : 'clock')}<span>${state}</span></p>` : ''}
  <div class="ad">
    <div class="ad-pics">${photos.length ? html`
      <div class="gal" data-gallery><div class="gal-track" tabindex="0" aria-label="${L('ছবি', 'Photos')}">${photos.map((p, i) => html`<button type="button" class="gal-slide" data-zoom="${i}"><img src="${c.photo(p.id, 'l')}" width="${p.w}" height="${p.h}" alt="${l.title}, ${L('ছবি', 'photo')} ${c.n(i + 1)}" ${i ? raw('loading="lazy"') : raw('fetchpriority="high"')}></button>`)}</div>
        ${photos.length > 1 ? html`<button type="button" class="gal-nav prev" data-step="-1" aria-label="${L('আগের ছবি', 'Previous photo')}">${icon(c, 'caret-left')}</button><button type="button" class="gal-nav next" data-step="1" aria-label="${L('পরের ছবি', 'Next photo')}">${icon(c, 'caret-right')}</button><p class="gal-count" aria-hidden="true"><span data-at>${c.n(1)}</span>/${c.n(photos.length)}</p>` : ''}</div>
      ${photos.length > 1 ? html`<div class="thumbs">${photos.map((p, i) => html`<button type="button" data-thumb="${i}" ${i ? '' : raw('aria-current="true"')} aria-label="${L('ছবি', 'Photo')} ${c.n(i + 1)}"><img src="${c.photo(p.id)}" alt="" width="88" height="66" loading="lazy"></button>`)}</div>` : ''}` : html`<div class="gal gal-none">${icon(c, `${s.icon ?? s.cat.icon}-duo`)}<p>${L('ছবি দেওয়া হয়নি', 'No photo')}</p></div>`}
    </div>
    <div class="ad-side">
      <div class="ad-head">
        <p class="ad-price">${priceText(c, l)}${unitText(c, l) ? html` <small>${unitText(c, l)}</small>` : ''}</p>
        ${words ? html`<p class="ad-words">${words}${l.price_type === 'negotiable' ? `, ${c.t(PRICE_TYPES.negotiable).toLowerCase()}` : ''}</p>` : l.price_type === 'negotiable' ? html`<p class="ad-words">${c.t(PRICE_TYPES.negotiable)}</p>` : ''}
        ${l.old_price ? html`<p class="ad-drop">${L('আগে ছিল', 'Was')} <s>৳${c.num(l.old_price)}</s></p>` : ''}
        <h1>${l.title}</h1>
        <ul class="ad-meta"><li>${icon(c, 'map-pin')}<a href="/search?upazila=${l.upazila}">${placeText(c, l)}</a></li><li>${icon(c, 'clock')}${timeAgo(l.bumped_at, c.lang)}</li><li>${icon(c, 'eye')}${L(`${c.num(l.views)} বার দেখা`, `${c.num(l.views)} views`)}</li>${l.kind !== 'sell' ? html`<li>${icon(c, 'tag')}${c.t(KINDS[l.kind].label)}</li>` : ''}</ul>
        ${mine ? html`<div class="ownbox"><a class="btn btn-line" href="/ad/${l.id}/edit">${icon(c, 'pencil-simple')}${L('বদলান', 'Edit')}</a><a class="btn btn-line" href="/me">${L('আমার বিজ্ঞাপন', 'My ads')}</a></div>` : ''}
        ${acts ? html`<div class="acts" data-ad="${l.id}">
          <button type="button" class="btn btn-go btn-lg" data-call>${icon(c, 'phone')}<span data-call-text>${L('নম্বর দেখুন', 'Show number')}</span></button>
          ${l.whatsapp ? html`<button type="button" class="btn btn-wa" data-wa aria-label="WhatsApp">${icon(c, 'whatsapp-logo')}<span>WhatsApp</span></button>` : ''}
          <a class="btn btn-line" href="/chat/new?ad=${l.id}" data-chat aria-label="${L('মেসেজ দিন', 'Message')}">${icon(c, 'chat-circle-dots')}<span>${L('মেসেজ দিন', 'Message')}</span></a></div>
          ${l.price && l.price_type === 'negotiable' && l.kind !== 'want' ? html`<form class="offer" method="post" action="/ad/${l.id}/offer"><label for="offer">${L('আপনার দাম বলুন', 'Make an offer')}</label><div class="offer-in"><span aria-hidden="true">৳</span><input id="offer" name="amount" inputmode="numeric" required placeholder="${c.num(askLess(l.price))}"><button class="btn btn-line" type="submit">${L('পাঠান', 'Send')}</button></div></form>` : ''}` : ''}
        <div class="ad-tools"><button type="button" class="link fav-text" data-fav="${l.id}" aria-pressed="${fav ? 'true' : 'false'}">${icon(c, 'heart', 'off')}${icon(c, 'heart-fill', 'on')}<span>${L('পছন্দে রাখুন', 'Save')}</span></button><a class="link" href="https://wa.me/?text=${share}" target="_blank" rel="noopener" data-share="${l.title}">${icon(c, 'share-network')}<span>${L('শেয়ার', 'Share')}</span></a>${mine ? '' : html`<button type="button" class="link" data-open="report">${icon(c, 'flag')}<span>${L('রিপোর্ট', 'Report')}</span></button>`}</div>
      </div>
      <div class="ad-seller">${sellerLine(c, seller)}${sellerAds > 1 ? html`<a class="more" href="/u/${seller.id}">${L(`এই বিক্রেতার আরও ${c.n(sellerAds - 1)}টি বিজ্ঞাপন`, `${sellerAds - 1} more from this seller`)}</a>` : ''}</div>
      <div class="ad-safe">${icon(c, 'shield-check')}<p>${L('জিনিস হাতে নিয়ে দেখে তারপর টাকা দিন। আগাম বিকাশ বা নগদে টাকা পাঠাবেন না।', 'See the item in person, then pay. Never send bKash or Nagad money in advance.')} <a href="/safety">${L('আরও পরামর্শ', 'More advice')}</a></p></div>
    </div>
    <div class="ad-body">
      ${facts.length ? html`<section><h2>${L('এক নজরে', 'Details')}</h2><dl class="facts">${facts.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></section>` : ''}
      ${l.descr ? html`<section><h2>${L('বিস্তারিত', 'Description')}</h2><p class="descr">${l.descr}</p></section>` : ''}
      <p class="muted fine">${L('বিজ্ঞাপন নম্বর', 'Ad number')} ${c.n(l.id)}</p>
    </div>
  </div>
  ${similar.length ? html`<section class="sec"><h2>${L('এমন আরও বিজ্ঞাপন', 'Similar ads')}</h2>${grid(c, similar, { cls: 'row' })}</section>` : ''}
</div>
${mine ? '' : html`<dialog id="report" class="sheet" aria-labelledby="report-h"><form method="post" action="/ad/${l.id}/report" data-ajax="report"><div class="sheet-head"><h2 id="report-h">${L('কী সমস্যা?', 'What is wrong?')}</h2><button type="button" class="iconbtn" data-close aria-label="${L('বন্ধ করুন', 'Close')}">${icon(c, 'x')}</button></div>
  <div class="picks">${Object.entries(REPORT_REASONS).map(([k, t], i) => html`<label class="pick"><input type="radio" name="reason" value="${k}" ${i ? '' : raw('checked')}><span>${c.t(t)}</span></label>`)}</div>
  ${field(c, { id: 'note', label: L('আরও কিছু বলবেন?', 'Anything to add?'), optional: true, control: html`<textarea id="note" name="note" rows="3" maxlength="500"></textarea>` })}
  <button class="btn btn-go full" type="submit">${L('রিপোর্ট পাঠান', 'Send report')}</button></form></dialog>`}
${photos.length ? html`<dialog id="zoom" class="zoom" aria-label="${L('বড় ছবি', 'Large photo')}"><button type="button" class="iconbtn" data-close aria-label="${L('বন্ধ করুন', 'Close')}">${icon(c, 'x')}</button><div class="zoom-track">${photos.map((p) => html`<img data-src="${c.photo(p.id, 'l')}" alt="" width="${p.w}" height="${p.h}">`)}</div></dialog>` : ''}` });
}

export function profileView(c, { u, ads, sold, blocked }) {
  const { L } = c, up = getUpazila(u.upazila), me = c.user?.id === u.id;
  return page(c, { title: u.name, noindex: !ads.length, cls: 'profile', body: html`<div class="wrap">
    <div class="prof">${u.avatar ? html`<img class="ava ava-lg" src="${c.photo(u.avatar)}" alt="" width="96" height="96">` : html`<span class="ava ava-lg" aria-hidden="true">${[...u.name][0]}</span>`}
      <div><h1>${u.name}</h1><ul class="ad-meta">${u.verified ? html`<li class="ver">${icon(c, 'seal-check-fill')}${L('নম্বর যাচাই করা', 'Verified number')}</li>` : ''}${up ? html`<li>${icon(c, 'map-pin')}${c.t(up.name)}</li>` : ''}<li>${icon(c, 'calendar-blank')}${L(`${formatDate(u.created_at, 'bn', { month: 'long', year: 'numeric' })} থেকে আছেন`, `Since ${formatDate(u.created_at, 'en', { month: 'long', year: 'numeric' })}`)}</li>${sold ? html`<li>${icon(c, 'handshake')}${L(`${c.n(sold)}টি বিক্রি করেছেন`, `${sold} sold`)}</li>` : ''}</ul>${u.about ? html`<p class="descr">${u.about}</p>` : ''}</div>
      ${me ? html`<a class="btn btn-line" href="/me/settings">${icon(c, 'pencil-simple')}${L('প্রোফাইল বদলান', 'Edit profile')}</a>` : c.user ? html`<form method="post" action="/u/${u.id}/block"><button class="link" type="submit">${icon(c, 'prohibit')}<span>${blocked ? L('ব্লক তুলে নিন', 'Unblock') : L('ব্লক করুন', 'Block')}</span></button></form>` : ''}</div>
    <section class="sec"><h2>${ads.length ? L(`${c.n(ads.length)}টি চালু বিজ্ঞাপন`, `${ads.length} live ad${ads.length === 1 ? '' : 's'}`) : L('এখন কোনো চালু বিজ্ঞাপন নেই', 'No live ads now')}</h2>${grid(c, ads)}</section></div>` });
}
export { adUrl, groupBd };
