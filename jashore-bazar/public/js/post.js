const { L, icon, toast, digits } = window.JB, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Step 1: find a category by typing */
const find = $('[data-catfind]');
find?.addEventListener('input', () => {
  const q = find.value.trim().toLowerCase().normalize('NFC'); let any = false;
  for (const d of $$('[data-catlist] details')) { let hit = false; for (const li of $$('li', d)) { const ok = !q || ` ${li.dataset.words.normalize('NFC')}`.includes(` ${q}`); li.hidden = !ok; hit ||= ok; } d.parentElement.hidden = !hit; any ||= hit; if (q && hit) { d.removeAttribute('name'); d.open = true; } else if (!q) d.open = false; }
  $('[data-catnone]').hidden = any;
});
const form = $('[data-post]');
if (form) setup(form);

function setup(f) {
  const editing = 'edit' in f.dataset, key = `draft:${f.dataset.post}`, el = f.elements;

  /* ---- Photos ---- */
  const zone = $('[data-photos]'), add = $('.shot-add'), input = $('[data-photo-input]'), msg = $('[data-photo-msg]'), max = Number(zone.dataset.max); let pending = 0;
  const shots = () => $$('.shot:not(.shot-add)', zone);
  const sync = () => { el.photos.value = shots().filter((s) => s.dataset.id).map((s) => s.dataset.id).join(','); add.hidden = shots().length >= max; save(); };
  const buttons = (s) => { if ($('.shot-btns', s)) return; const b = document.createElement('div'); b.className = 'shot-btns'; b.innerHTML = `<button type="button" data-first aria-label="${L('প্রথমে আনুন', 'Make first')}">${icon('star')}</button><button type="button" data-drop aria-label="${L('ছবি সরান', 'Remove photo')}">${icon('x')}</button>`; s.append(b); };
  shots().forEach(buttons);
  zone.addEventListener('click', (e) => { const s = e.target.closest('.shot'); if (e.target.closest('[data-drop]')) { s.remove(); sync(); } else if (e.target.closest('[data-first]')) { zone.prepend(s); sync(); } });

  /** Shrinks a photo in the browser first, so posting works on a slow connection. */
  async function shrink(file, side = 1600, quality = 0.86) {
    const known = /^image\/(jpeg|png|webp)$/.test(file.type); // iPhones also hand over HEIC, which the server cannot read
    if (known && file.size < 400_000 && side === 1600) return file;
    try { const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, side / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close(); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality)); return b && (!known || b.size < file.size) ? b : file; } catch { return file; }
  }
  const send = (blob, onProgress) => new Promise((ok, no) => { const x = new XMLHttpRequest(), d = new FormData(); d.append('photo', blob, 'photo.jpg'); x.open('POST', '/api/photos'); x.setRequestHeader('accept', 'application/json'); x.responseType = 'json'; x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total); x.onload = () => (x.status === 200 ? ok(x.response) : no(Object.assign(new Error(x.response?.error ?? ''), { status: x.status }))); x.onerror = () => no(new Error(L('ইন্টারনেট সংযোগ দেখুন', 'Check your internet connection'))); x.send(d); });
  async function upload(file) {
    const s = document.createElement('div'), img = new Image(), bar = document.createElement('progress'); s.className = 'shot busy'; img.src = URL.createObjectURL(file); img.alt = ''; bar.max = 1; bar.value = 0; s.append(img, bar); add.before(s); pending++; add.hidden = shots().length >= max;
    try { const show = (v) => { bar.value = v; }; let r; try { r = await send(await shrink(file), show); } catch (e) { if (e.status !== 413) throw e; r = await send(await shrink(file, 1100, 0.7), show); } s.dataset.id = r.id; URL.revokeObjectURL(img.src); img.src = r.url; buttons(s); s.classList.remove('busy'); } catch (e) { s.remove(); msg.textContent = `${L('একটি ছবি যোগ হয়নি।', 'One photo was not added.')} ${e.message}`; } finally { bar.remove(); pending--; sync(); }
  }
  input.addEventListener('change', async () => { const files = [...input.files], room = max - shots().length; input.value = ''; msg.textContent = files.length > room ? L(`সর্বোচ্চ ${digits(max)}টি ছবি দেওয়া যায়`, `You can add up to ${max} photos`) : ''; const q = files.slice(0, room); await Promise.all([0, 1].map(async () => { while (q.length) await upload(q.shift()); })); });
  zone.addEventListener('dragover', (e) => e.preventDefault()); zone.addEventListener('drop', (e) => { e.preventDefault(); for (const x of [...e.dataTransfer.files].filter((x) => x.type.startsWith('image/')).slice(0, max - shots().length)) upload(x); });

  /* ---- Price in words, right under the number ---- */
  const latin = (s) => s.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)), hint = $('#price-h'), said = hint?.textContent;
  const words = (n) => { const out = []; for (const [size, b, e] of [[1e7, 'কোটি', 'crore'], [1e5, 'লাখ', 'lakh'], [1e3, 'হাজার', 'thousand'], [1e2, 'শো', 'hundred']]) { const q = Math.floor(n / size); if (q) { out.push(`${digits(q)} ${L(b, e)}`); n %= size; } } if (n) out.push(digits(n)); return `${out.join(' ')} ${L('টাকা', 'taka')}`; };
  const showPrice = () => { const n = Number(latin(el.price.value).replace(/[,\s]/g, '')); hint.textContent = n ? words(n) : said; };
  el.price.addEventListener('input', showPrice); if (el.price.value) showPrice();

  /* ---- Fields that depend on each other ---- */
  const shape = () => {
    const kind = el.kind.value, type = el.price_type.value; $('[data-price]').hidden = type === 'ask' || type === 'free'; const cond = $('[data-cond]'); if (cond) cond.hidden = kind === 'want';
    if (el.unit?.options) { const rent = kind === 'rent', units = ['month', 'day', 'year']; for (const o of el.unit.options) { o.hidden = o.disabled = rent ? !units.includes(o.value) : o.dataset.rent === '1'; } if (el.unit.selectedOptions[0]?.disabled) el.unit.value = [...el.unit.options].find((o) => !o.disabled).value; }
  };
  const areas = JSON.parse($('#areas-data').textContent), list = $('#areas');
  const fillAreas = () => list.replaceChildren(...(areas[el.upazila.value] ?? []).map((v) => Object.assign(document.createElement('option'), { value: v })));
  /* A title from brand, model and year, until the seller writes their own */
  let own = !!el.title.value; el.title.addEventListener('input', () => { own = !!el.title.value; });
  const nameIt = () => { if (own) return; const t = ['a_brand', 'a_model', 'a_year'].map((n) => el[n]?.value.trim()).filter(Boolean); if (t.length > 1) el.title.value = t.join(' '); };

  /* ---- Draft kept on this phone ---- */
  let timer; const KEEP = 14 * 864e5;
  function save() { if (editing) return; clearTimeout(timer); timer = setTimeout(() => { const d = Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string')); try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), d, thumbs: shots().filter((s) => s.dataset.id).map((s) => [s.dataset.id, $('img', s).getAttribute('src')]) })); } catch { /* private mode */ } }, 400); }
  if (!editing && !$('.field.bad')) { try { const s = JSON.parse(localStorage.getItem(key) ?? 'null'); if (s && Date.now() - s.at < KEEP && (s.d.title || s.d.descr || s.thumbs.length)) {
    for (const [k, v] of Object.entries(s.d)) if (k !== 'photos' && el[k]) { if (el[k].type === 'checkbox') el[k].checked = true; else el[k].value = v; }
    if (Date.now() - s.at < 20 * 36e5) for (const [id, src] of s.thumbs) { const d = document.createElement('div'), im = new Image(); d.className = 'shot'; d.dataset.id = id; im.alt = ''; im.onerror = () => { d.remove(); sync(); }; im.src = src; d.append(im); add.before(d); buttons(d); }
    own = !!el.title.value; showPrice(); sync(); toast(L('আগের লেখাটা ফিরিয়ে আনলাম', 'We brought back your earlier draft')); } } catch { try { localStorage.removeItem(key); } catch { /* storage is switched off */ } } }
  shape(); fillAreas();
  f.addEventListener('input', () => { save(); }); f.addEventListener('change', (e) => { shape(); if (e.target.name === 'upazila') fillAreas(); nameIt(); save(); });

  f.addEventListener('submit', (e) => {
    if (pending) { e.preventDefault(); toast(L('ছবি আপলোড শেষ হোক, একটু অপেক্ষা করুন', 'Wait a moment, photos are still uploading')); return; }
    const bad = [], need = (n, ok, b, en) => { const box = $(`[data-field="${n}"]`); if (!box) return; box.classList.toggle('bad', !ok); el[n].setAttribute('aria-invalid', !ok); if (!ok) { $('.hint', box).textContent = L(b, en); bad.push(n); } };
    need('title', [...el.title.value.trim()].length >= 5, 'শিরোনামে অন্তত ৫টি অক্ষর লিখুন', 'Write at least 5 characters');
    if (!$('[data-price]').hidden) { const v = latin(el.price.value).replace(/[,\s৳]/g, ''); need('price', /^\d+$/.test(v) || (v === '' && ['want', 'seek'].includes(el.kind.value)), 'দাম শুধু সংখ্যায় লিখুন', 'Write the price in numbers'); }
    need('upazila', !!el.upazila.value, 'উপজেলা বেছে নিন', 'Choose an upazila');
    need('phone', /^(\+?88)?01[3-9]\d{8}$/.test(latin(el.phone.value).replace(/[\s-]/g, '')), '১১ সংখ্যার মোবাইল নম্বর দিন', 'Enter an 11-digit mobile number');
    if (bad.length) { e.preventDefault(); el[bad[0]].focus(); return; }
    clearTimeout(timer); try { localStorage.removeItem(key); } catch { /* private mode */ }
    setTimeout(() => { const b = $('[data-submit]'); if (b) b.disabled = true; });
  });
  addEventListener('pageshow', () => { $('[data-submit]').disabled = false; });
}
