// NOORIYAH থিমের সব ইন্টারঅ্যাকশন। দাম আর ব্যাগের হিসাব WooCommerce-এর, এখানে শুধু দেখানো।
// স্লাইডার আর খোঁজার নিয়ম ../../src/app.js থেকে আসে (wordpress/build.mjs বসায়)।
{
  const NR = window.NR;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // /en/ পেজে lang="en" থাকে: t('বাংলা', 'English') থেকে ঠিক ভাষাটা নেয়
  const EN = document.documentElement.lang === 'en';
  const t = (bangla, english) => (EN ? english : bangla);
  const bn = (n) => { const s = Number(n).toLocaleString('en-IN'); return EN ? s : s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]); };
  const taka = (n) => `৳${bn(n)}`;
  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const icon = (d) => {
    const box = document.createElement('template');
    box.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    return box.content.firstChild;
  };
  const say = (text) => { const s = $('#say'); s.textContent = ''; requestAnimationFrame(() => { s.textContent = text; }); };
  const jq = () => window.jQuery;

  // ── ব্যাগ: গোনা আর রাখা ─────────────────────
  const cookie = (n) => (document.cookie.match(new RegExp(`(?:^|; )${n}=([^;]*)`)) || [])[1] || '';
  const url = (name) => NR.ajax.replace('%%endpoint%%', name);
  const KEY = 'nooriyah-bag';
  // @use jar
  const paintCount = (n, sum = 0) => {
    $$('.nr-count').forEach((c) => { c.textContent = bn(n); c.dataset.n = n; c.dataset.sum = sum; });
    paintJar(n, sum);
    $$('[data-bag-link]').forEach((a) => a.setAttribute('aria-label', n ? t(`ব্যাগ, ${bn(n)}টি পণ্য`, `Cart, ${n} item${n > 1 ? 's' : ''}`) : t('ব্যাগ, খালি', 'Cart, empty')));
  };
  const fill = (d) => {
    if (!d?.fragments) return;
    // jQuery থাকলে তাকে দিয়েই বসানো: Pixel তার AddToCart এই টুকরোর ভেতরের script দিয়ে পাঠায়, outerHTML সেটা চালায় না
    Object.entries(d.fragments).forEach(([where, html]) => {
      if (jq()) jq()(where).replaceWith(html);
      else $$(where).forEach((x) => { x.outerHTML = html; });
    });
    counted(d.cart_hash);
  };
  const counted = (hash) => {
    const { n: had, sum: worth } = $('.nr-count')?.dataset || {};
    const n = Number(had || 0); const sum = Number(worth || 0);
    paintCount(n, sum);
    try { sessionStorage.setItem(KEY, JSON.stringify([hash || cookie('woocommerce_cart_hash'), n, sum])); } catch { /* জমা না থাকলে পরের পেজে আবার জিজ্ঞেস করে */ }
  };
  // পেজ cache থেকে এলেও গোনা ঠিক থাকে: ব্যাগে কিছু থাকলেই শুধু জিজ্ঞেস করে, আর একই ব্যাগ হলে আগের গোনাই চলে
  const count = async (fresh) => {
    const hash = cookie('woocommerce_cart_hash');
    if (!cookie('woocommerce_items_in_cart')) { paintCount(0); return; }
    try {
      const [h, n, sum] = JSON.parse(sessionStorage.getItem(KEY) || '[]');
      if (!fresh && h && h === hash) { paintCount(n, sum); return; }
    } catch { /* নিচে নতুন করে আনে */ }
    try { fill(await (await fetch(url('get_refreshed_fragments'), { method: 'POST' })).json()); } catch { /* পরের পেজে আবার চেষ্টা */ }
  };
  count();
  addEventListener('pageshow', (e) => { if (e.persisted) count(); });

  const done = (b) => {
    if (!b?.classList.contains('add')) return;
    dropIn(b);
    b.classList.add('done');
    clearTimeout(b.t);
    b.t = setTimeout(() => b.classList.remove('done'), 1800);
    const what = (b.getAttribute('aria-label') || '').replace(/ (?:ব্যাগে রাখুন|প্রি-অর্ডার করুন)$/, '').replace(/^Add (.*) to cart$/, '$1').replace(/^Pre-order /, '');
    say(t(`${what} ব্যাগে রাখা হয়েছে`, `${what} added to cart`));
  };
  /** WooCommerce-এর নিজের দরজা দিয়েই রাখে, তাই স্টক, Pixel আর অন্য প্লাগইনের নিয়ম আগের মতোই চলে। */
  const put = async (data, b) => {
    const $b = jq() ? jq()(b) : null;
    if ($b) jq()(document.body).trigger('adding_to_cart', [$b, Object.fromEntries(data)]);
    b.classList.add('loading');
    try {
      const d = await (await fetch(url('add_to_cart'), { method: 'POST', body: data })).json();
      if (d.error) { location.href = d.product_url || location.href; return false; }
      if (NR.go) { location.href = NR.go; return false; }
      // WooCommerce-এর নিজের script পেজে থাকলে টুকরো সে-ই বসায়। দুবার বসালে Pixel-এর AddToCart-ও দুবার যেত।
      const was = $('.nr-count');
      if ($b) jq()(document.body).trigger('added_to_cart', [d.fragments, d.cart_hash, $b]);
      if (!$b || was?.isConnected) fill(d);
      return true;
    } catch {
      return null;
    } finally {
      b.classList.remove('loading');
    }
  };
  const wooHas = () => jq() && window.wc_add_to_cart_params;
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.ajax_add_to_cart');
    if (!b || wooHas() || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (b.classList.contains('loading')) return;
    const data = new FormData();
    Object.entries(b.dataset).forEach(([k, v]) => data.append(k, v));
    const ok = await put(data, b);
    if (ok) done(b);
    else if (ok === null) location.href = b.href;
  });

  // @use slider
  // @use rows

  // ── খোঁজা ──────────────────────────────────
  // @use find
  const search = $('#search');
  let index = null;
  const load = async () => {
    if (index) return;
    try {
      index = (await (await fetch(NR.index)).json()).map((p) => ({ p, text: norm(`${p.n} ${p.f} ${p.c}`) }));
    } catch { index = null; }
    if (search.open) paintHits();
  };
  const paintHits = () => {
    if (!index) return;
    const q = $('#q').value;
    const hits = find(q, index);
    $('#hits').replaceChildren(...hits.map(({ p }) => el('li', {}, el('a', { href: p.u },
      el('span', { className: p.cut ? 'pic' : 'pic photo' }, el('img', { src: p.i, alt: '', loading: 'lazy' })),
      el('span', {}, el('b', { textContent: p.n }), el('i', { textContent: p.g ? t('এখন স্টকে নেই', 'Out of stock now') : p.c })),
      el('span', { className: 'hp', textContent: p.p })))));
    $('#nohit').hidden = hits.length > 0;
    $('#hit-count').textContent = q ? t(`${bn(hits.length)}টি পণ্য পাওয়া গেছে`, `${hits.length} product${hits.length === 1 ? '' : 's'} found`) : '';
  };
  $$('[data-open]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    const d = $(`#${b.dataset.open}`);
    d.showModal();
    if (d === search) { load(); paintHits(); $('#q').select(); }
  }));
  $('[data-open="search"]')?.addEventListener('pointerdown', load);
  $$('dialog.search, dialog.menu').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
  $('#q')?.addEventListener('input', paintHits);
  $('#search-form')?.addEventListener('submit', (e) => {
    const q = $('#q').value.trim();
    const hits = index && q ? find(q, index) : null;
    if (!q) e.preventDefault();
    else if (hits?.length === 1) { e.preventDefault(); $('#hits a').click(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.target.closest('input, textarea, select') && !$('dialog[open]')) { e.preventDefault(); $('[data-open="search"]').click(); }
  });

  // ── + / − : WooCommerce-এর সংখ্যার ঘর লুকিয়ে তার জায়গায় বড় বোতাম ──
  const steppers = () => $$('.quantity input[type="number"]').forEach((input) => {
    if (input.closest('.quantity').querySelector('.step') || input.readOnly) return;
    const num = (v, or) => (v === '' || v === null || Number.isNaN(Number(v)) ? or : Number(v));
    const least = () => Math.max(1, num(input.min, 1));
    const out = el('output', { textContent: bn(num(input.value, 1)) });
    const move = (d) => {
      const by = num(input.step, 1) || 1;
      const n = Math.min(num(input.max, 999) || 999, Math.max(least(), num(input.value, 1) + d * by));
      if (n === num(input.value, 1)) return;
      input.value = n;
      out.textContent = bn(n);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const btn = (d, label, path) => {
      const b = el('button', { type: 'button' }, icon(path));
      b.setAttribute('aria-label', label);
      b.addEventListener('click', () => move(d));
      return b;
    };
    const box = el('div', { className: 'step' }, btn(-1, t('একটা কমান', 'One less'), 'M5 12h14'), out, btn(1, t('একটা বাড়ান', 'One more'), 'M12 5v14M5 12h14'));
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', input.getAttribute('aria-label') || t('পরিমাণ', 'Quantity'));
    input.classList.add('visually-hidden');
    input.tabIndex = -1;
    input.after(box);
  });
  steppers();

  // ── পণ্যের পেজ ─────────────────────────────
  const buy = $('#nr-buy');
  if (buy) {
    const shot = $('#shot');
    const qty = () => Math.max(1, Number($('input[name="quantity"]', buy)?.value || 1));
    const radios = $$('.size input', buy);
    const picked = () => radios.find((r) => r.checked);
    const vid = $('input[name="variation_id"]', buy);
    // কোনো প্লাগইন WooCommerce-এর সাইজের স্ক্রিপ্ট আনলে সেটাও যেন ঠিক সাইজটা জানে
    let select;
    if (radios.length) {
      select = el('select', { tabIndex: -1, name: radios[0].name }, ...radios.map((r) => el('option', { value: r.value, textContent: r.dataset.label, className: 'attached enabled' })));
      select.dataset.attribute_name = radios[0].name;
      const box = el('div', { className: 'variations', hidden: true }, select);
      buy.prepend(box);
    }
    const paint = () => {
      const r = picked();
      const d = r ? r.dataset : buy.dataset;
      const q = qty();
      if (r) {
        vid.value = d.id;
        if (select.value !== r.value) { select.value = r.value; select.dispatchEvent(new Event('change', { bubbles: true })); }
        if (shot.getAttribute('src') !== d.pic) {
          shot.removeAttribute('width'); shot.removeAttribute('height');
          shot.src = d.pic;
          shot.closest('.prod-wall').classList.toggle('photo', d.cut !== '1');
        }
        shot.style.setProperty('--s', d.high);
      }
      const line = (label) => {
        const p = el('span', { className: 'price' }, el('small', { textContent: label }), el('b', { textContent: taka(d.price * q) }));
        if (Number(d.was)) p.append(' ', el('s', { textContent: taka(d.was * q) }));
        return p;
      };
      const many = [d.label, q > 1 ? t(`${bn(q)}টি`, `${q} pcs`) : ''].filter(Boolean).join(', ');
      $('.now').replaceChildren(line(q > 1 ? t(`${many}, প্রতিটি ${taka(d.price)}`, `${many}, ${taka(d.price)} each`) : d.label));
      $('[data-bb]')?.replaceChildren(line(many));
      const wa = $('[data-wa-one]', buy);
      const full = `${buy.dataset.name}${d.label ? ` (${d.label})` : ''}`;
      if (wa) wa.href = NR.wa + encodeURIComponent('pre' in buy.dataset
        ? t(`আসসালামু আলাইকুম, ${full} ${bn(q)}টি প্রি-অর্ডার করতে চাই।`, `Assalamu alaikum, I would like to pre-order ${q} × ${full}.`)
        : t(`আসসালামু আলাইকুম, ${full} ${bn(q)}টি নিতে চাই।`, `Assalamu alaikum, I would like to buy ${q} × ${full}.`));
    };
    buy.addEventListener('change', (e) => { if (e.target !== select) paint(); });
    paint();
    // নিচের বারের বোতাম আসল বোতামটাই চাপে, যাতে Pixel আর Modern Cart ওটাকে চেনে
    $('[data-buy-now]')?.addEventListener('click', (e) => { e.preventDefault(); $('.single_add_to_cart_button', buy).click(); });
    const added = () => {
      dropIn($('.single_add_to_cart_button', buy));
      $('.said', buy).replaceChildren(t('ব্যাগে রাখা হয়েছে। ', 'Added to cart. '), el('a', { href: NR.cart, textContent: t('ব্যাগ দেখুন', 'View cart') }));
      $('[data-bb]')?.replaceChildren(el('a', { className: 'bb-link', href: NR.cart, textContent: t('রাখা হয়েছে, ব্যাগ দেখুন', 'Added, view cart') }));
    };
    buy.addEventListener('submit', async (e) => {
      const b = $('.single_add_to_cart_button', buy);
      // অন্য প্লাগইন যদি ফর্মটা নিজে সামলায় তাহলে সরে দাঁড়াই
      if (e.defaultPrevented || buy.classList.contains('nr-plain')) return;
      e.preventDefault();
      if (b.classList.contains('loading')) return;
      const data = new FormData(buy);
      const id = vid ? vid.value : b.value;
      data.delete('add-to-cart');
      data.set('product_id', id);
      const ok = await put(data, b);
      if (ok === null) { buy.classList.add('nr-plain'); buy.requestSubmit(b); return; }
      if (ok) added();
    });
  }
  $$('[data-shot]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const shot = $('#shot');
    shot.removeAttribute('width'); shot.removeAttribute('height');
    shot.src = a.href;
    shot.style.setProperty('--s', 100);
    shot.closest('.prod-wall').classList.toggle('photo', a.dataset.cut !== '1');
  }));

  // bKash নম্বর কপি
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
    } catch {
      const box = el('textarea', { value: b.dataset.copy });
      b.after(box); box.select(); document.execCommand('copy'); box.remove();
    }
    b.textContent = b.dataset.done;
    say(b.dataset.done);
  });

  // ── WooCommerce-এর নিজের পাতা: ব্যাগ আর চেকআউট ──
  if (jq()) {
    const body = jq()(document.body);
    body.on('added_to_cart', (e, fragments, hash, $b) => { if (wooHas()) done($b?.[0]); });
    // Modern Cart-এর মতো প্লাগইন নিজে ব্যাগ বদলালে গোনাটা মিলিয়ে নেওয়া
    body.on('wc_fragments_refreshed wc_fragments_loaded removed_from_cart', () => counted());
    // ব্যাগে সংখ্যা বদলালে "আপডেট" চাপতে হয় না
    let wait;
    body.on('change', '.woocommerce-cart-form .quantity input', () => {
      clearTimeout(wait);
      wait = setTimeout(() => { const b = $('.woocommerce-cart-form [name="update_cart"]'); if (b) { b.disabled = false; b.click(); } }, 500);
    });
    body.on('updated_wc_div wc_cart_emptied', () => { steppers(); count(true); });
  }
}
