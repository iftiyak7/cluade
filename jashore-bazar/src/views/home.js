import { html } from '../util.js';
import { CATEGORIES, getCat } from '../data/catalog.js';
import { page, icon, districtMap, searchBox } from './layout.js';
import { grid } from './cards.js';

export function homeView(c, { latest, featured, rows, special }) {
  const { L, counts } = c;
  const jash = getCat('jashore');
  return page(c, { cls: 'home', hero: true, canonical: '/', scripts: [], ld: { '@context': 'https://schema.org', '@type': 'WebSite', name: c.config.siteName[1], alternateName: c.config.siteName[0], url: c.config.siteUrl, potentialAction: { '@type': 'SearchAction', target: `${c.config.siteUrl}/search?q={q}`, 'query-input': 'required name=q' } }, body: html`
<section class="hero"><div class="wrap hero-in">
  <div class="hero-say">
    <h1>${L('যশোরের সব বেচাকেনা এক জায়গায়', 'Everything for sale in Jashore')}</h1>
    <p>${L('ফ্ল্যাট, জমি, বাইক, ফোন, গরু-ছাগল: যা খুঁজছেন, আপনার উপজেলাতেই আছে।', 'Flats, land, bikes, phones, livestock: find it in your own upazila.')}</p>
    ${searchBox(c, { id: 'q-hero' })}
    <ul class="hero-links"><li><a href="/search?sub=flat&kind=rent">${L('ফ্ল্যাট ভাড়া', 'Flats to rent')}</a></li><li><a href="/search?sub=motorbike">${L('মোটরসাইকেল', 'Motorbikes')}</a></li><li><a href="/search?sub=phone">${L('মোবাইল ফোন', 'Phones')}</a></li><li><a href="/search?sub=land">${L('জমি', 'Land')}</a></li></ul>
  </div>
  <div class="hero-map">${districtMap(c, { counts: counts.upazila })}</div>
</div></section>
<div class="wrap">
  <nav class="cats" aria-label="${L('ক্যাটাগরি', 'Categories')}">${CATEGORIES.map((k) => html`<a class="cat" href="/search?cat=${k.id}">${icon(c, `${k.icon}-duo`)}<span class="cat-name">${c.t(k.name)}</span>${counts.cat[k.id] ? html`<span class="cat-n">${c.n(counts.cat[k.id])}</span>` : ''}</a>`)}</nav>
  ${featured.length ? html`<section class="sec"><h2>${L('ফিচার্ড বিজ্ঞাপন', 'Featured ads')}</h2>${grid(c, featured, { cls: 'row', eager: 2 })}</section>` : ''}
  <section class="sec"><div class="sec-head"><h2>${L('যশোরে আজ নতুন যা এলো', 'New in Jashore')}</h2>${latest.length ? html`<a class="more" href="/search">${L('সব দেখুন', 'See all')}</a>` : ''}</div>
    ${latest.length ? grid(c, latest, { eager: featured.length ? 0 : 4 }) : html`<div class="first"><p>${L('বাজার আজই খুলল। প্রথম বিজ্ঞাপনটা আপনার হোক।', 'The bazar has just opened. Make the first ad yours.')}</p><a class="btn btn-go btn-lg" href="/post">${icon(c, 'plus')}${L('প্রথম বিজ্ঞাপন দিন', 'Post the first ad')}</a></div>`}
  </section>
</div>
<section class="jash"><div class="wrap">
  <h2>${L('যশোরের যশ, খেজুরের রস', 'What Jashore is known for')}</h2>
  <p class="jash-p">${L('গুড়, ফুল, কাঁথা আর মিষ্টি কিনুন, যাঁরা নিজের হাতে বানান তাঁদের কাছ থেকে।', 'Molasses, flowers, kantha and sweets, bought from the people who make them.')}</p>
  <ul class="jash-links">${jash.subs.map((s) => html`<li><a href="/search?sub=${s.id}">${icon(c, `${s.icon}-duo`)}<span>${c.t(s.name)}</span></a></li>`)}</ul>
  ${special.length ? grid(c, special, { cls: 'row' }) : ''}
</div></section>
${rows.length ? html`<div class="wrap">${rows.map((r) => html`<section class="sec"><div class="sec-head"><h2>${c.t(r.cat.name)}</h2><a class="more" href="/search?cat=${r.cat.id}">${L('সব দেখুন', 'See all')}</a></div>${grid(c, r.items, { cls: 'row' })}</section>`)}</div>` : ''}` });
}
