import { html, raw } from '../util.js';
import { CATEGORIES, getCat, getSub, KINDS, CONDITIONS } from '../data/catalog.js';
import { UPAZILAS, getUpazila } from '../data/places.js';
import { SORTS, PAGE, filterToQuery } from '../search.js';
import { page, icon, empty } from './layout.js';
import { card, attrText } from './cards.js';

/** The heading says what the visitor is looking at: 'মোটরসাইকেল, ঝিকরগাছা'. */
export function describe(c, f) {
  const what = f.sub ? c.t(getSub(f.sub).name) : f.cat ? c.t(getCat(f.cat).name) : '';
  const kind = f.kind && f.kind !== 'sell' ? c.t(KINDS[f.kind].label) : '';
  const where = f.upazila ? c.t(getUpazila(f.upazila).name) : '';
  const head = [f.q ? `“${f.q}”` : '', [what, kind].filter(Boolean).join(' ')].filter(Boolean).join(' ');
  return [head || (where ? '' : c.L('সব বিজ্ঞাপন', 'All ads')), where].filter(Boolean).join(', ');
}

function chips(c, f) {
  const out = [], add = (text, change) => out.push(html`<li><a class="chip on" href="${filterToQuery(f, change)}">${text}${icon(c, 'x')}<span class="vh">${c.L('সরান', 'Remove')}</span></a></li>`);
  if (f.kind) add(c.t(KINDS[f.kind].label), { kind: '' });
  if (f.cond) add(c.t(CONDITIONS[f.cond]), { cond: '' });
  if (f.min !== undefined || f.max !== undefined) add(`৳${f.min !== undefined ? c.num(f.min) : c.n(0)} ${c.L('থেকে', 'to')} ${f.max !== undefined ? '৳' + c.num(f.max) : c.L('যেকোনো', 'any')}`, { min: '', max: '' });
  if (f.photo) add(c.L('ছবিসহ', 'With photos'), { photo: '' });
  const s = getSub(f.sub), seen = new Set();
  for (const k of Object.keys(f.attrs)) {
    const id = k.replace(/_(min|max)$/, ''); if (seen.has(id)) continue; seen.add(id);
    const fd = s.fields.find((x) => x.id === id);
    if (fd.type === 'number') { const a = f.attrs[`${id}_min`], b = f.attrs[`${id}_max`]; add(`${c.t(fd.label)}: ${a !== undefined ? c.n(a) : ''}${a !== undefined && b !== undefined ? c.L(' থেকে ', ' to ') : a !== undefined ? c.L(' বা বেশি', ' or more') : ''}${b !== undefined ? c.n(b) + (a === undefined ? c.L(' পর্যন্ত', ' or less') : '') : ''}`, { [`${id}_min`]: '', [`${id}_max`]: '' }); } else add(`${c.t(fd.label)}: ${attrText(c, fd, f.attrs[k])}`, { [k]: '' });
  }
  return out;
}

function filters(c, f) {
  const { L } = c, s = getSub(f.sub), k = getCat(f.cat);
  const radio = (name, opts, cur) => html`<div class="seg">${[['', L('সব', 'All')], ...opts].map(([v, t]) => html`<label><input type="radio" name="${name}" value="${v}" ${(cur ?? '') === v ? raw('checked') : ''}><span>${t}</span></label>`)}</div>`;
  const range = (a, b, va, vb, label) => html`<div class="range"><input name="${a}" inputmode="decimal" value="${va ?? ''}" placeholder="${L('সর্বনিম্ন', 'Min')}" aria-label="${label}, ${L('সর্বনিম্ন', 'minimum')}"><span>${L('থেকে', 'to')}</span><input name="${b}" inputmode="decimal" value="${vb ?? ''}" placeholder="${L('সর্বোচ্চ', 'Max')}" aria-label="${label}, ${L('সর্বোচ্চ', 'maximum')}"></div>`;
  const kinds = s ? s.kinds : k ? [...new Set(k.subs.flatMap((x) => x.kinds))] : ['sell', 'rent', 'want'];
  return html`<form class="filters" action="/search" data-filters>
    ${f.q ? html`<input type="hidden" name="q" value="${f.q}">` : ''}${f.sort ? html`<input type="hidden" name="sort" value="${f.sort}">` : ''}
    <div class="field"><label for="f-cat">${L('ক্যাটাগরি', 'Category')}</label><select id="f-cat" name="cat"><option value="">${L('সব ক্যাটাগরি', 'All categories')}</option>${CATEGORIES.map((x) => html`<option value="${x.id}" ${x.id === f.cat ? raw('selected') : ''}>${c.t(x.name)}</option>`)}</select></div>
    ${k ? html`<div class="field"><label for="f-sub">${L('ধরন', 'Type')}</label><select id="f-sub" name="sub"><option value="">${L('সব', 'All')}</option>${k.subs.map((x) => html`<option value="${x.id}" ${x.id === f.sub ? raw('selected') : ''}>${c.t(x.name)}</option>`)}</select></div>` : ''}
    <div class="field"><label for="f-upa">${L('উপজেলা', 'Upazila')}</label><select id="f-upa" name="upazila"><option value="">${L('সারা যশোর', 'All Jashore')}</option>${UPAZILAS.map((u) => html`<option value="${u.id}" ${u.id === f.upazila ? raw('selected') : ''}>${c.t(u.name)}</option>`)}</select></div>
    ${kinds.length > 1 ? html`<fieldset class="field"><legend>${L('কী ধরনের বিজ্ঞাপন', 'Ad type')}</legend>${radio('kind', kinds.map((x) => [x, c.t(KINDS[x].label)]), f.kind)}</fieldset>` : ''}
    <fieldset class="field"><legend>${L('দাম (টাকা)', 'Price (taka)')}</legend>${range('min', 'max', f.min, f.max, L('দাম', 'Price'))}</fieldset>
    ${!s || s.condition ? html`<fieldset class="field"><legend>${L('অবস্থা', 'Condition')}</legend>${radio('cond', [['new', c.t(CONDITIONS.new)], ['used', c.t(CONDITIONS.used)]], f.cond)}</fieldset>` : ''}
    ${(s?.fields ?? []).filter((x) => x.filter).map((x) => x.type === 'number' ? html`<fieldset class="field"><legend>${c.t(x.label)}${x.unit ? ` (${c.t(x.unit)})` : ''}</legend>${range(`${x.id}_min`, `${x.id}_max`, f.attrs[`${x.id}_min`], f.attrs[`${x.id}_max`], c.t(x.label))}</fieldset>`
      : x.type === 'select' ? html`<div class="field"><label for="f-${x.id}">${c.t(x.label)}</label><select id="f-${x.id}" name="${x.id}"><option value="">${L('সব', 'All')}</option>${x.options.map((o) => html`<option value="${o.v}" ${f.attrs[x.id] === o.v ? raw('selected') : ''}>${attrText(c, x, o.v)}</option>`)}</select></div>`
        : html`<div class="field"><label for="f-${x.id}">${c.t(x.label)}</label><input id="f-${x.id}" name="${x.id}" value="${f.attrs[x.id] ?? ''}" list="dl-${x.id}"><datalist id="dl-${x.id}">${(x.suggest ?? []).map((v) => html`<option value="${v}">`)}</datalist></div>`)}
    <label class="check"><input type="checkbox" name="photo" value="1" ${f.photo ? raw('checked') : ''}><span>${L('শুধু ছবিসহ বিজ্ঞাপন', 'Only ads with photos')}</span></label>
    <div class="filters-end"><button class="btn btn-go full" type="submit">${L('ফলাফল দেখুন', 'Show results')}</button><a class="btn btn-line full" href="${filterToQuery({ q: f.q, attrs: {} })}">${L('সব ফিল্টার মুছুন', 'Clear filters')}</a></div>
  </form>`;
}

export function searchView(c, { f, res, pageNo, saved }) {
  const { L } = c, title = describe(c, f), active = chips(c, f), k = getCat(f.cat);
  const next = pageNo * PAGE < res.total ? filterToQuery(f, { page: pageNo + 1 }) : null;
  const total = res.near ? 0 : res.total;
  return page(c, { title, cls: 'browse', scripts: ['search'], canonical: filterToQuery({ cat: f.cat, sub: f.sub, upazila: f.upazila, attrs: {} }), noindex: !!(f.q || pageNo > 1 || active.length), search: { q: f.q, upazila: f.upazila, hidden: [...(f.sub ? [['sub', f.sub]] : f.cat ? [['cat', f.cat]] : [])] }, body: html`
<div class="wrap browse-in">
  <aside class="side" id="filters"><div class="sheet-head side-head"><h2>${L('ফিল্টার', 'Filters')}</h2><button type="button" class="iconbtn" data-filters-close aria-label="${L('বন্ধ করুন', 'Close')}">${icon(c, 'x')}</button></div>${filters(c, f)}</aside>
  <div class="results" id="results" data-total="${total}">
    <div class="results-head"><div><h1>${title}</h1><p class="muted">${total ? L(`${c.num(total)}টি বিজ্ঞাপন`, `${c.num(total)} ad${total === 1 ? '' : 's'}`) : ''}</p></div>
      <div class="results-tools"><button type="button" class="btn btn-line only-small" data-filters-open>${icon(c, 'sliders-horizontal')}${L('ফিল্টার', 'Filters')}${active.length ? html` <span class="badge">${c.n(active.length)}</span>` : ''}</button>
        <label class="sort"><span class="vh">${L('সাজান', 'Sort')}</span><select data-sort>${Object.entries(SORTS).map(([v, t]) => html`<option value="${filterToQuery(f, { sort: v === 'new' ? '' : v })}" ${(f.sort ?? 'new') === v ? raw('selected') : ''}>${c.t(t)}</option>`)}</select></label></div></div>
    ${!f.cat && !f.q ? html`<ul class="chips">${CATEGORIES.map((x) => html`<li><a class="chip" href="${filterToQuery(f, { cat: x.id })}">${icon(c, `${x.icon}-duo`)}${c.t(x.name)}</a></li>`)}</ul>` : k && !f.sub ? html`<ul class="chips">${k.subs.map((x) => html`<li><a class="chip" href="${filterToQuery(f, { cat: '', sub: x.id })}">${c.t(x.name)}${c.counts.sub[x.id] ? html` <span class="muted">${c.n(c.counts.sub[x.id])}</span>` : ''}</a></li>`)}</ul>` : ''}
    ${active.length ? html`<ul class="chips">${active}</ul>` : ''}
    ${res.fixed ? html`<p class="near">${L(`“${res.fixed}” লিখলে যা পাওয়া যায়, তা দেখাচ্ছি।`, `Showing results for “${res.fixed}”.`)}</p>` : ''}
    ${res.near ? html`<p class="near">${L('হুবহু মেলে এমন কিছু নেই। কাছাকাছি যা আছে, দেখুন।', 'Nothing matches every word. These come close.')}</p>` : ''}
    ${res.rows.length ? html`<h2 class="vh">${L('বিজ্ঞাপন', 'Ads')}</h2><div class="grid" id="grid">${res.rows.map((l, i) => card(c, l, { eager: i < 4 }))}</div>` : empty(c, { ic: 'magnifying-glass', title: L('এখানে এখনো কোনো বিজ্ঞাপন নেই', 'No ads here yet'), text: L('অন্য শব্দ বা অন্য এলাকায় খুঁজে দেখুন। নিচের বোতামে চাপ দিলে, নতুন বিজ্ঞাপন এলেই জানিয়ে দেব।', 'Try another word or area. Or save this search and we will tell you when an ad arrives.') })}
    ${next ? html`<a class="btn btn-line btn-lg loadmore" href="${next}" rel="next" data-more>${L('আরও দেখুন', 'Show more')}</a>` : ''}
    ${f.q || f.cat || f.upazila ? html`<form class="alertbox" method="post" action="/me/searches"><input type="hidden" name="query" value="${filterToQuery(f).split('?')[1] ?? ''}">${icon(c, saved ? 'check-circle' : 'bell')}<p>${saved ? L('এই খোঁজ সংরক্ষিত আছে। নতুন বিজ্ঞাপন এলে জানাব।', 'This search is saved. We will tell you about new ads.') : L('এমন নতুন বিজ্ঞাপন এলে খবর চান?', 'Want to know when a new ad like this arrives?')}</p>${saved ? html`<a class="btn btn-line" href="/me/searches">${L('আমার খোঁজ', 'My searches')}</a>` : html`<button class="btn btn-line" type="submit">${L('আমাকে জানান', 'Tell me')}</button>`}</form>` : ''}
  </div>
</div>` });
}
