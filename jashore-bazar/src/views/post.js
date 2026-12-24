import { html, raw, jsonScript } from '../util.js';
import { CATEGORIES, KINDS, UNITS, PRICE_TYPES, CONDITIONS, RENT_UNITS } from '../data/catalog.js';
import { UPAZILAS } from '../data/places.js';
import { MAX_PHOTOS } from '../photos.js';
import { page, icon, field } from './layout.js';
import { attrText } from './cards.js';

export function pickCategoryView(c, open) {
  const { L } = c;
  return page(c, { title: L('বিজ্ঞাপন দিন', 'Post an ad'), noindex: true, cls: 'post', foot: false, scripts: ['post'], body: html`<div class="wrap narrow">
    <h1>${L('কী বিক্রি করবেন?', 'What are you selling?')}</h1>
    <div class="catfind">${icon(c, 'magnifying-glass')}<input type="search" data-catfind placeholder="${L('লিখুন: বাইক, ফ্রিজ, গরু', 'Type: bike, fridge, cow')}" aria-label="${L('ক্যাটাগরি খুঁজুন', 'Find a category')}" autocomplete="off"></div>
    <ul class="catlist" data-catlist>${CATEGORIES.map((k) => html`<li><details name="cat" ${open === k.id ? raw('open') : ''}><summary>${icon(c, `${k.icon}-duo`)}<span>${c.t(k.name)}</span>${icon(c, 'caret-down', 'caret')}</summary>
      <ul>${k.subs.map((s) => html`<li data-words="${[...s.name, s.words, ...k.name].join(' ').toLowerCase()}"><a href="/post/${s.id}">${c.t(s.name)}${icon(c, 'caret-right')}</a></li>`)}</ul></details></li>`)}</ul>
    <p class="muted" data-catnone hidden>${L('মেলেনি। কাছাকাছি ক্যাটাগরি বেছে নিন, যেমন "সংগ্রহের জিনিস ও অন্যান্য"।', 'No match. Choose the nearest category, such as "Collectibles and other".')}</p>
  </div>` });
}

export function postFormView(c, { sub, v = {}, errors = {}, photos = [], edit }) {
  const { L } = c, a = v.attrs ?? {}, kind = v.kind ?? sub.kinds[0];
  const val = (k, d = '') => v[k] ?? d;
  const bad = Object.keys(errors).length;
  const attr = (f) => { const id = `a_${f.id}`, err = errors[id], cur = a[f.id] ?? '';
    const control = f.type === 'select' ? (f.options.length <= 4
      ? html`<div class="seg" id="${id}">${f.options.map((o) => html`<label><input type="radio" name="${id}" value="${o.v}" ${cur === o.v ? raw('checked') : ''}><span>${attrText(c, f, o.v)}</span></label>`)}</div>`
      : html`<select id="${id}" name="${id}"><option value="">${L('বেছে নিন', 'Choose')}</option>${f.options.map((o) => html`<option value="${o.v}" ${cur === o.v ? raw('selected') : ''}>${attrText(c, f, o.v)}</option>`)}</select>`)
      : f.type === 'number' ? html`<div class="unit"><input id="${id}" name="${id}" inputmode="decimal" autocomplete="off" value="${cur}">${f.unit ? html`<span>${c.t(f.unit)}</span>` : ''}</div>`
        : html`<input id="${id}" name="${id}" maxlength="${f.maxlength}" autocomplete="off" value="${cur}" ${f.suggest ? html`list="dl-${f.id}"` : ''}>${f.suggest ? html`<datalist id="dl-${f.id}">${f.suggest.map((x) => html`<option value="${x}">`)}</datalist>` : ''}`;
    return f.type === 'select' && f.options.length <= 4 ? html`<fieldset class="field"><legend>${c.t(f.label)}</legend>${control}</fieldset>` : field(c, { id, label: c.t(f.label), error: err, control }); };
  const units = [...new Set([...sub.units, ...(sub.kinds.includes('rent') ? RENT_UNITS : [])])];
  return page(c, { title: edit ? L('বিজ্ঞাপন বদলান', 'Edit ad') : `${L('বিজ্ঞাপন দিন', 'Post an ad')}: ${c.t(sub.name)}`, noindex: true, cls: 'post', foot: false, tabs: false, scripts: ['post'], body: html`<div class="wrap narrow">
    <h1>${edit ? L('বিজ্ঞাপন বদলান', 'Edit your ad') : c.t(sub.name)}</h1>
    <p class="muted">${c.t(sub.cat.name)}${edit ? '' : html` <a href="/post?cat=${sub.cat.id}">${L('ক্যাটাগরি বদলান', 'Change category')}</a>`}</p>
    ${bad ? html`<p class="banner bad" role="alert">${icon(c, 'warning')}<span>${L('লাল চিহ্ন দেওয়া ঘরগুলো ঠিক করে আবার চাপ দিন।', 'Fix the fields marked in red and try again.')}</span></p>` : ''}
    <form method="post" action="${edit ? `/ad/${edit}/edit` : `/post/${sub.id}`}" class="postform" data-post="${sub.id}" ${edit ? raw('data-edit') : ''} novalidate>
      <section class="block"><h2>${L('ছবি', 'Photos')}</h2><p class="muted">${L(`প্রথম ছবিটাই সবাই আগে দেখবে। সর্বোচ্চ ${c.n(MAX_PHOTOS)}টি।`, `The first photo is the one people see. Up to ${MAX_PHOTOS}.`)}</p>
        <div class="photos" data-photos data-max="${MAX_PHOTOS}">${photos.map((p) => html`<div class="shot" data-id="${p.id}"><img src="${c.photo(p.id)}" alt=""></div>`)}<label class="shot shot-add">${icon(c, 'camera-plus')}<span>${L('ছবি দিন', 'Add photos')}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple data-photo-input></label></div>
        <input type="hidden" name="photos" value="${photos.map((p) => p.id).join(',')}"><p class="hint" data-photo-msg role="status"></p></section>
      <section class="block"><h2>${L('জিনিসটা কেমন', 'About it')}</h2>
        ${sub.kinds.length > 1 ? html`<fieldset class="field"><legend>${L('আপনি কী করতে চান', 'What do you want to do')}</legend><div class="seg" data-kinds>${sub.kinds.map((k) => html`<label><input type="radio" name="kind" value="${k}" ${k === kind ? raw('checked') : ''}><span>${c.t(KINDS[k].post)}</span></label>`)}</div></fieldset>` : html`<input type="hidden" name="kind" value="${sub.kinds[0]}">`}
        ${field(c, { id: 'title', label: L('শিরোনাম', 'Title'), error: errors.title, hint: L('নাম, মডেল বা মাপ লিখলে ক্রেতা সহজে খুঁজে পায়', 'A name, model or size helps buyers find it'), control: html`<input id="title" name="title" maxlength="90" required autocomplete="off" value="${val('title')}">` })}
        ${sub.condition ? html`<fieldset class="field" data-cond><legend>${L('অবস্থা', 'Condition')}</legend><div class="seg">${['used', 'new'].map((k) => html`<label><input type="radio" name="cond" value="${k}" ${(v.cond ?? 'used') === k ? raw('checked') : ''}><span>${c.t(CONDITIONS[k])}</span></label>`)}</div></fieldset>` : ''}
        ${sub.fields.length ? html`<div class="pair">${sub.fields.map(attr)}</div>` : ''}
        ${field(c, { id: 'descr', label: L('বিস্তারিত', 'Description'), optional: true, hint: L('কেন বিক্রি করছেন, কোনো সমস্যা আছে কি না, সঙ্গে কী কী পাবেন', 'Why you are selling, any faults, what comes with it'), control: html`<textarea id="descr" name="descr" rows="5" maxlength="4000">${val('descr')}</textarea>` })}</section>
      <section class="block"><h2>${L('দাম', 'Price')}</h2>
        <fieldset class="field"><legend class="vh">${L('দামের ধরন', 'Price type')}</legend><div class="seg" data-ptype>${Object.entries(PRICE_TYPES).map(([k, t]) => html`<label><input type="radio" name="price_type" value="${k}" ${val('price_type', 'negotiable') === k ? raw('checked') : ''}><span>${c.t(t)}</span></label>`)}</div></fieldset>
        <div class="pricerow" data-price>${field(c, { id: 'price', label: L('টাকা', 'Taka'), error: errors.price, control: html`<div class="unit unit-pre"><span>৳</span><input id="price" name="price" inputmode="numeric" autocomplete="off" value="${v.price ?? v.rawPrice ?? ''}"></div>` })}
          ${units.length > 1 ? field(c, { id: 'unit', label: L('হিসাব', 'Per'), control: html`<select id="unit" name="unit">${units.map((u) => html`<option value="${u}" data-rent="${RENT_UNITS.includes(u) && !sub.units.includes(u) ? 1 : 0}" ${val('unit', sub.units[0]) === u ? raw('selected') : ''}>${u === 'total' ? L('মোট দাম', 'Total price') : c.t(UNITS[u])}</option>`)}</select>` }) : html`<input type="hidden" name="unit" value="${units[0]}">`}</div></section>
      <section class="block"><h2>${L('কোথায় আর কীভাবে যোগাযোগ', 'Place and contact')}</h2>
        <div class="pair">${field(c, { id: 'upazila', label: L('উপজেলা', 'Upazila'), error: errors.upazila, control: html`<select id="upazila" name="upazila" required><option value="">${L('বেছে নিন', 'Choose')}</option>${UPAZILAS.map((u) => html`<option value="${u.id}" ${val('upazila', c.user.upazila) === u.id ? raw('selected') : ''}>${c.t(u.name)}</option>`)}</select>` })}
        ${field(c, { id: 'area', label: L('এলাকা', 'Area'), optional: true, control: html`<input id="area" name="area" maxlength="60" list="areas" autocomplete="off" value="${val('area')}"><datalist id="areas"></datalist>` })}
        ${field(c, { id: 'phone', label: L('মোবাইল নম্বর', 'Mobile number'), error: errors.phone, hint: L('কেউ চাপ দিলে তবেই দেখা যাবে', 'Shown only when someone taps for it'), control: html`<input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required value="${v.phone ?? v.rawPhone ?? c.user.phone}">` })}</div>
        <label class="check"><input type="checkbox" name="whatsapp" value="1" ${v.whatsapp ? raw('checked') : ''}><span>${L('এই নম্বরে WhatsApp আছে', 'This number has WhatsApp')}</span></label></section>
      <div class="postbar"><button class="btn btn-go btn-lg" type="submit" data-submit>${edit ? L('বদল সংরক্ষণ করুন', 'Save changes') : L('বিজ্ঞাপন প্রকাশ করুন', 'Publish ad')}</button><p class="fine muted">${L('প্রকাশ করলে', 'By publishing you accept the')} <a href="/rules">${L('বিজ্ঞাপনের নিয়ম', 'posting rules')}</a> ${L('মেনে নিচ্ছেন', '')}</p></div>
    </form>
    <script type="application/json" id="areas-data">${jsonScript(Object.fromEntries(UPAZILAS.map((u) => [u.id, u.areas])))}</script>
  </div>` });
}
