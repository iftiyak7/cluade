// NOORIYAH দোকানের সব ইন্টারঅ্যাকশন: ব্যাগ, খোঁজা, সাইজ বদলানো, WhatsApp অর্ডার।
// পণ্যের তালিকা products.js থেকে আসে (window.NR), যেটা build.mjs বানায়।
{
  const { products: P, wa: WA } = window.NR;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // en/ ফোল্ডারের পেজগুলো English: t('বাংলা', 'English') থেকে ঠিক ভাষাটা নেয়
  const EN = document.documentElement.lang === 'en';
  const t = (bangla, english) => (EN ? english : bangla);
  const ROOT = EN ? '../' : '';
  const bn = (n) => { const s = Number(n).toLocaleString('en-IN'); return EN ? s : s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]); };
  const taka = (n) => `৳${bn(n)}`;
  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const icon = (name) => {
    const box = document.createElement('template');
    box.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${window.NR.icons[name]}</svg>`;
    return box.content.firstChild;
  };
  const nameOf = (p) => (EN ? p.en : p.n);
  /** সাইজের নাম এই ভাষায়। ব্যাগে সবসময় বাংলা নামটাই জমা থাকে, তাই ভাষা বদলালেও ব্যাগ একই। */
  const sizeName = (p, z) => (EN && p.sizes.find((x) => x.l === z)?.e) || z;

  // ── ব্যাগ ──────────────────────────────────
  const KEY = 'nooriyah-bag-v1';
  let memory = [];
  const read = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      memory = Array.isArray(raw) ? raw : [];
    } catch { /* ব্যক্তিগত মোডে localStorage নাও থাকতে পারে */ }
    return memory.filter((l) => P[l.s] && P[l.s].stock !== false && P[l.s].sizes.some((x) => x.l === l.z && !x.out) && l.q > 0);
  };
  const write = (lines) => {
    memory = lines;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* পেজ বদলালে ব্যাগ থাকবে না */ }
    paintCount();
  };
  const sizeOf = (l) => P[l.s].sizes.find((x) => x.l === l.z) || {};
  const priceOf = (l) => sizeOf(l).p;
  const addLine = (s, z, q = 1) => {
    const lines = read();
    const same = lines.find((l) => l.s === s && l.z === z);
    if (same) same.q = Math.min(99, same.q + q); else lines.push({ s, z, q });
    write(lines);
  };
  const paintCount = () => {
    const lines = read();
    const n = lines.reduce((a, l) => a + l.q, 0);
    paintJar(n, lines.reduce((a, l) => a + (priceOf(l) || 0) * l.q, 0));
    $$('[data-count]').forEach((c) => { c.textContent = bn(n); c.dataset.n = n; });
    $$('[data-bag-link]').forEach((a) => a.setAttribute('aria-label', n ? t(`ব্যাগ, ${bn(n)}টি পণ্য`, `Cart, ${n} item${n > 1 ? 's' : ''}`) : t('ব্যাগ, খালি', 'Cart, empty')));
  };
  const say = (text) => { const s = $('#say'); if (s) { s.textContent = ''; requestAnimationFrame(() => { s.textContent = text; }); } };

  // @shared jar: WordPress থিমও এই অংশটা নেয়
  // ── পাশের বয়াম: ব্যাগে যত পণ্য তত মধু, আর পেজের কোনো বোতাম বা দাম ঢেকে রাখে না ──
  const jar = $('[data-jar]');
  const paintJar = (n, sum) => {
    if (!jar) return;
    $('[data-jar-n]', jar).textContent = n ? t(`${bn(n)}টি`, `${n} item${n > 1 ? 's' : ''}`) : t('ব্যাগ', 'Cart');
    $('[data-jar-sum]', jar).textContent = n ? (sum ? taka(sum) : t('দেখুন', 'View')) : t('খালি', 'Empty');
    jar.style.setProperty('--full', n ? Math.min(94, 26 + n * 12) : 0);
  };
  /** পণ্যের ছবি উড়ে বয়ামে পড়ে, ঢাকনা খোলে আর বন্ধ হয়। */
  const dropIn = (from) => {
    if (!jar?.getClientRects().length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    jar.classList.remove('catch');
    void jar.offsetWidth;
    jar.classList.add('catch');
    const img = $('.cpic img', from.closest('.card') || document.createElement('i')) || $('#shot');
    if (!img?.complete) return;
    let a = img.getBoundingClientRect();
    if (a.bottom < 0 || a.top > innerHeight) a = from.getBoundingClientRect();
    const z = $('.jar-lid', jar).getBoundingClientRect();
    const size = Math.min(a.width, a.height, 200);
    const fly = el('img', { src: img.currentSrc || img.src, alt: '', className: 'fly' });
    const x = a.left + (a.width - size) / 2; const y = a.top + (a.height - size) / 2;
    Object.assign(fly.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
    document.body.append(fly);
    const dx = z.left + z.width / 2 - x - size / 2; const dy = z.top - y - size / 2;
    fly.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx * 0.6}px, ${Math.min(dy, 0) - 40}px) scale(0.5)`, opacity: 1, offset: 0.6, easing: 'ease-in' },
      { transform: `translate(${dx}px, ${dy + 24}px) scale(0.14)`, opacity: 0.6 },
    ], { duration: 640, easing: 'ease-out' }).onfinish = () => fly.remove();
  };
  if (jar) {
    // যেখানে থামলেন সেখানে বয়ামের নিচে বোতাম বা দাম পড়লে কাছের ফাঁকা জায়গায় সরে যায়
    const solid = '.btn, .price, .pname, .more, .arrow, .dots, .row-bar, .step, .qty, .sizes, .slide h2, .slide p, summary, input, select, textarea, .chaty-widget, #moderncart-floating-cart';
    const dodge = () => {
      const { left, height } = jar.getBoundingClientRect();
      const bar = $$('.thumbbar, .buybar').find((x) => x.getClientRects().length);
      const top = ($('.top')?.getBoundingClientRect().bottom || 0) + 8;
      const end = (bar ? bar.getBoundingClientRect().top : innerHeight) - 14 - height;
      const home = jar.offsetTop;
      const inWay = $$(solid).filter((x) => !jar.contains(x) && !x.closest('.thumbbar, .buybar, .top, dialog')).map((x) => [x.getBoundingClientRect(), x.matches('.btn, .arrow, input') ? 4 : 1])
        .filter(([r]) => r.width && r.right > left - 4 && r.left < innerWidth && r.bottom > top && r.top < innerHeight);
      const cost = (y) => inWay.reduce((sum, [r, w]) => sum + w * Math.max(0, Math.min(r.bottom, y + height) - Math.max(r.top, y)), Math.abs(y - home) * 0.12);
      let best = Math.max(top, Math.min(home, end));
      let least = cost(best);
      for (let y = top; y <= end; y += 8) { const c = cost(y); if (c < least) { least = c; best = y; } }
      jar.style.setProperty('--dy', `${Math.round(best - home)}px`);
    };
    let rest;
    const settle = () => { clearTimeout(rest); rest = setTimeout(dodge, 160); };
    addEventListener('scroll', settle, { passive: true });
    addEventListener('resize', settle);
    addEventListener('load', settle);
    settle();
  }
  // @end

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    addLine(b.dataset.add, b.dataset.size);
    dropIn(b);
    b.classList.add('done');
    const p = P[b.dataset.add];
    const what = `${nameOf(p)}, ${sizeName(p, b.dataset.size)}`;
    say(t(`${what} ব্যাগে রাখা হয়েছে`, `${what} added to cart`));
    clearTimeout(b.t);
    b.t = setTimeout(() => b.classList.remove('done'), 1600);
  });

  // @shared slider: WordPress থিমও এই অংশটা নেয়
  // ── হোমের স্লাইডার: আঙুলে সরে, নিজে থেকে বদলায়, ছুঁলে বা থামালে থামে ──
  // Elementor-এ হোম বদলানোর সময় নিজে নড়ে না, নইলে যেটা বদলাচ্ছেন সেটা সরে যেত
  const editing = location.search.includes('elementor-preview=');
  const slider = (box) => {
    if (box.nrOn) return;
    box.nrOn = true;
    const track = $('.track', box);
    const slides = [...track.children];
    const dots = $$('[data-dot]', box);
    const hold = $('[data-hold]', box);
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    if (slides.length < 2) return;
    let at = 0; let busy = false; let timer;
    $$('.arrow, .dots', box).forEach((x) => { x.hidden = false; });
    const step = () => slides[1].offsetLeft - slides[0].offsetLeft;
    const show = (i) => { at = i; dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'))); };
    const go = (i) => {
      const n = (i + slides.length) % slides.length;
      // শেষ থেকে প্রথমে ফেরার সময় সব স্লাইড পেরিয়ে দৌড়ায় না, সোজা চলে যায়
      track.scrollTo({ left: n * step(), behavior: calm.matches || Math.abs(n - at) > 1 ? 'instant' : 'smooth' });
      show(n);
    };
    track.addEventListener('scroll', () => { clearTimeout(track.t); track.t = setTimeout(() => show(Math.round(track.scrollLeft / step())), 90); }, { passive: true });
    const held = (on) => {
      box.toggleAttribute('data-held', on);
      hold.setAttribute('aria-label', on ? t('স্লাইড চালু করুন', 'Play slides') : t('স্লাইড থামান', 'Pause slides'));
    };
    const tick = () => { if (!busy && !document.hidden && !box.hasAttribute('data-held')) go(at + 1); };
    const restart = () => { clearInterval(timer); timer = setInterval(tick, 5500); };
    box.addEventListener('pointerenter', () => { busy = true; });
    box.addEventListener('pointerleave', () => { busy = false; restart(); });
    box.addEventListener('focusin', (e) => { busy = e.target.matches(':focus-visible'); });
    box.addEventListener('focusout', () => { busy = false; });
    $$('[data-go]', box).forEach((b) => b.addEventListener('click', () => { go(at + Number(b.dataset.go)); restart(); }));
    dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.dataset.dot)); restart(); }));
    hold.addEventListener('click', () => { held(!box.hasAttribute('data-held')); restart(); });
    held(calm.matches || editing);
    restart();
    // প্রথম ছবি আসার পরে বাকিগুলো আগেভাগে আনা, যাতে বদলানোর সময় ফাঁকা না দেখায়
    addEventListener('load', () => setTimeout(() => $$('img[loading="lazy"]', track).forEach((i) => { i.loading = 'eager'; }), 1200));
  };
  $$('[data-slider]').forEach(slider);

  // ── দোকান পেজ: কোন তাকে আছি ────────────────
  const cats = $$('.catbar a[href^="#"]');
  if (cats.length && 'IntersectionObserver' in window) {
    const mark = (id) => cats.forEach((a) => {
      const on = a.hash === `#${id}`;
      if (on === (a.getAttribute('aria-current') === 'true')) return;
      a.setAttribute('aria-current', on);
      if (on) a.parentElement.scrollTo({ left: a.offsetLeft - a.parentElement.clientWidth / 2 + a.clientWidth / 2 });
    });
    const secs = $$('.wall-sec');
    const look = () => mark((secs.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.35).pop() || secs[0]).id);
    const watch = new IntersectionObserver(look, { rootMargin: '-35% 0px -60% 0px' });
    secs.forEach((s) => watch.observe(s));
    look();
  }

  // @end
  // @shared rows: WordPress থিমও এই অংশটা নেয়
  // ── হোমের পণ্যের সারি: একটা করে নিজে সরে আর ঘুরতেই থাকে; ছুঁলে, মাউস রাখলে বা থামালে থামে ──
  const slideRow = (row, k = 0) => {
    if (row.nrOn) return;
    row.nrOn = true;
    const rail = $('.rail', row);
    const hold = $('[data-hold]', row);
    const thumb = $('.row-track i', row);
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const order = [...rail.children];
    let busy = false; let seen = false; let rest;
    const pos = (c) => c.offsetLeft - rail.firstElementChild.offsetLeft;
    const room = () => rail.scrollWidth - rail.clientWidth;
    const now = () => [...rail.children].reduce((a, c) => (Math.abs(pos(c) - rail.scrollLeft) < Math.abs(pos(a) - rail.scrollLeft) ? c : a));
    const go = (left) => rail.scrollTo({ left, behavior: calm.matches ? 'instant' : 'smooth' });
    const turn = (d) => {
      const at = now();
      // এক মাথার কার্ড অন্য মাথায় যায়, চোখের সামনেরটা একই জায়গায় থাকে। তাই শেষে গিয়ে পেছনে দৌড়াতে হয় না।
      const swap = (move) => { move(); rail.scrollTo({ left: pos(at), behavior: 'instant' }); };
      if (d > 0) {
        while (at !== rail.firstElementChild && !(at.nextElementSibling && pos(at.nextElementSibling) <= room() + 1)) swap(() => rail.append(rail.firstElementChild));
        const next = at.nextElementSibling;
        if (next && pos(next) <= room() + 1) go(pos(next));
        else go(rail.scrollLeft < room() - 1 ? room() : 0);
        return;
      }
      if (at === rail.firstElementChild && order.length > 1 && pos(rail.children[1]) <= room() + 1) swap(() => rail.prepend(rail.lastElementChild));
      go(pos(at.previousElementSibling || at));
    };
    const paint = () => { if (thumb) thumb.style.transform = `translateX(${order.indexOf(now()) * 100}%)`; };
    const fit = () => { row.toggleAttribute('data-still', room() < 8); paint(); };
    const held = (on) => {
      row.toggleAttribute('data-held', on);
      const says = rail.classList.contains('says');
      hold.setAttribute('aria-label', on ? t(`${says ? 'রিভিউ' : 'পণ্য'} সরানো চালু করুন`, `Play ${says ? 'reviews' : 'products'}`) : t(`${says ? 'রিভিউ' : 'পণ্য'} সরানো থামান`, `Pause ${says ? 'reviews' : 'products'}`));
    };
    const wake = (ms) => { clearTimeout(rest); rest = setTimeout(() => { busy = false; }, ms); };
    const stop = () => { clearTimeout(rest); busy = true; };
    if (thumb) thumb.style.width = `${100 / order.length}%`;
    $$('.arrow, .row-bar', row).forEach((x) => { x.hidden = false; });
    rail.addEventListener('scroll', () => { clearTimeout(rail.t); rail.t = setTimeout(paint, 80); }, { passive: true });
    row.addEventListener('pointerenter', stop);
    row.addEventListener('pointerdown', stop);
    row.addEventListener('pointerleave', (e) => wake(e.pointerType === 'mouse' ? 800 : 5000));
    row.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) stop(); });
    row.addEventListener('focusout', () => wake(800));
    $$('[data-turn]', row).forEach((b) => b.addEventListener('click', () => turn(Number(b.dataset.turn))));
    hold.addEventListener('click', () => held(!row.hasAttribute('data-held')));
    addEventListener('resize', fit);
    held(calm.matches || editing);
    fit();
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(([x]) => {
      seen = x.isIntersecting;
      // পাশের ছবি আগেভাগে আনা, যাতে সরার সময় ফাঁকা না দেখায়
      if (seen) $$('img[loading="lazy"]', rail).forEach((i) => { i.loading = 'eager'; });
    }, { threshold: 0.5 }).observe(rail);
    // সব সারি একসাথে না নড়ে একটু আগে-পরে নড়ে
    setTimeout(() => setInterval(() => { if (seen && !busy && !document.hidden && !row.hasAttribute('data-held') && !$('dialog[open]')) turn(1); }, Number(row.dataset.row) || 3200), k * 700);
  };
  $$('[data-row]').forEach(slideRow);
  // @end

  // ── খোঁজা: বাংলা, English বা Banglish ─────────
  const search = $('#search');
  // @shared find: WordPress থিমও এই অংশটা নেয়
  const norm = (s) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  // "shorishar" আর "sorisar" যেন একই জিনিস খোঁজে
  const loose = (s) => s.replace(/sh/g, 's').replace(/ch|c/g, 'k').replace(/[aeiou]/g, '').replace(/h/g, '').replace(/(.)\1+/g, '$1');
  const find = (q, index) => {
    const words = norm(q).split(' ').filter(Boolean);
    if (!words.length) return index;
    const hit = index.filter((x) => words.every((w) => x.text.includes(w)));
    if (hit.length) return hit;
    return index.filter((x) => {
      const all = x.text.split(' ').map(loose);
      return words.every((w) => {
        const l = loose(w);
        // "fuler" লিখলেও যেন "ful" মেলে
        return l.length > 1 && all.some((y) => y.startsWith(l) || (y.length > 1 && l.startsWith(y) && l.length - y.length < 2));
      });
    });
  };
  // @end
  const index = Object.entries(P).map(([s, p]) => ({ s, p, text: norm(`${p.n} ${p.en} ${p.f} ${p.cn}`) }));
  const pic = (p, src = p.img) => {
    const box = el('span', { className: 'pic' }, el('img', { src: `${ROOT}img/${src}-s.webp`, alt: '', loading: 'lazy' }));
    return box;
  };
  const from = (p) => {
    const there = p.sizes.filter((x) => x.p && !x.out).map((x) => x.p);
    if (p.stock === false) return '';
    if (!there.length) return t('দাম জেনে নিন', 'Ask for price');
    return there.length > 1 ? t(`${taka(Math.min(...there))} থেকে`, `From ${taka(Math.min(...there))}`) : taka(there[0]);
  };
  const paintHits = () => {
    const q = $('#q').value;
    const hits = find(q, index);
    $('#hits').replaceChildren(...hits.map(({ s, p }) => el('li', {}, el('a', { href: `${s}.html` },
      pic(p),
      el('span', {}, el('b', { textContent: nameOf(p) }), el('i', { textContent: p.stock === false ? t('এখন স্টকে নেই', 'Out of stock now') : t(p.cn, p.ce) })),
      el('span', { className: 'hp', textContent: from(p) })))));
    $('#nohit').hidden = hits.length > 0;
    $('#hit-count').textContent = q ? t(`${bn(hits.length)}টি পণ্য পাওয়া গেছে`, `${hits.length} product${hits.length === 1 ? '' : 's'} found`) : '';
  };
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const d = $(`#${b.dataset.open}`);
    d.showModal();
    if (d === search) { paintHits(); $('#q').select(); }
  }));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
  $('#q')?.addEventListener('input', paintHits);
  $('#search-form')?.addEventListener('submit', (e) => { e.preventDefault(); $('#hits a')?.click(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.target.closest('input, textarea') && !$('dialog[open]')) { e.preventDefault(); $('[data-open="search"]').click(); }
  });

  // ── + / − গোনার বোতাম ───────────────────────
  const stepper = (n, onChange, name) => {
    const out = el('output', { textContent: bn(n) });
    const btn = (d, label, ic) => {
      const b = el('button', { type: 'button' }, icon(ic));
      b.setAttribute('aria-label', label);
      b.addEventListener('click', () => { n = Math.max(1, Math.min(99, n + d)); out.textContent = bn(n); onChange(n); });
      return b;
    };
    const box = el('div', { className: 'qty' }, btn(-1, t('একটা কমান', 'One less'), 'minus'), out, btn(1, t('একটা বাড়ান', 'One more'), 'plus'));
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', name);
    return box;
  };

  // ── পণ্যের পেজ ─────────────────────────────
  const buy = $('[data-buy]');
  if (buy) {
    const slug = buy.dataset.buy;
    const p = P[slug];
    let q = 1;
    const size = () => $('input[name="size"]:checked', buy)?.value ?? p.sizes[0].l;
    const paint = () => {
      const z = size();
      const { p: price, w: was, img, h } = p.sizes.find((x) => x.l === z);
      const shot = $('#shot');
      if (shot && !shot.src.endsWith(`/${img}.webp`)) { shot.removeAttribute('width'); shot.removeAttribute('height'); shot.src = `${ROOT}img/${img}.webp`; }
      shot?.style.setProperty('--s', h);
      const now = $('.now', buy);
      const label = sizeName(p, z);
      const times = t(`${label}, ${bn(q)}টি`, `${label}, ${q} pcs`);
      if (p.stock === false) return;
      if (price) {
        const line = el('span', { className: 'price' }, el('small', { textContent: q > 1 ? t(`${times}, প্রতিটি ${taka(price)}`, `${times}, ${taka(price)} each`) : label }), el('b', { textContent: taka(price * q) }));
        if (was) line.append(' ', el('s', { textContent: taka(was * q) }));
        now.replaceChildren(line);
        const short = line.cloneNode(true);
        $('small', short).textContent = q > 1 ? times : label;
        $('[data-bb]')?.replaceChildren(short);
      } else {
        now.replaceChildren(el('p', { className: 'ask' }, t(`${label}: দাম WhatsApp-এ জানিয়ে দেব`, `${label}: we will tell you the price on WhatsApp`)));
      }
      const wa = $('[data-wa-one]', buy);
      if (wa) wa.href = `${WA}?text=${encodeURIComponent(t(`আসসালামু আলাইকুম, ${p.n} (${z}) ${bn(q)}টি নিতে চাই।`, `Assalamu alaikum, I would like to buy ${q} × ${p.en} (${label}).`))}`;
    };
    $('[data-qty]', buy)?.replaceWith(stepper(1, (n) => { q = n; paint(); }, t('পরিমাণ', 'Quantity')));
    $$('input[name="size"]', buy).forEach((i) => i.addEventListener('change', paint));
    $$('[data-put]').forEach((b) => b.addEventListener('click', () => {
      addLine(slug, size(), q);
      dropIn(b);
      $('[data-bb]')?.replaceChildren(el('a', { className: 'bb-link', href: 'bag.html', textContent: t('রাখা হয়েছে, ব্যাগ দেখুন', 'Added, view cart') }));
      $('.said', buy).replaceChildren(t('ব্যাগে রাখা হয়েছে। ', 'Added to cart. '), el('a', { href: 'bag.html', textContent: t('ব্যাগ দেখুন', 'View cart') }));
    }));
    paint();
  }

  // ── ব্যাগ ও অর্ডার ───────────────────────────
  const bag = $('#bag');
  if (bag) {
    const form = $('#order');
    const link = $('#send');
    const val = (n) => form.elements[n].value.trim();
    const digits = (s) => s.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, '').replace(/^880/, '0');
    const money = () => {
      const lines = read();
      const area = $('input[name="area"]:checked', form);
      return { lines, sum: lines.reduce((a, l) => a + (priceOf(l) || 0) * l.q, 0), open: lines.filter((l) => !priceOf(l)).length, area: area.nextElementSibling.firstChild.textContent, ship: Number(area.dataset.charge) };
    };
    const message = () => {
      const { lines, sum, open, area, ship } = money();
      const row = (l, i) => `${bn(i + 1)}. ${nameOf(P[l.s])}, ${sizeName(P[l.s], l.z)} × ${bn(l.q)}${priceOf(l) ? ` = ${taka(priceOf(l) * l.q)}` : t(' (দাম জানাবেন)', ' (please tell me the price)')}`;
      const line = (name, v) => `${name}: ${v}`;
      return [t('আসসালামু আলাইকুম, NOORIYAH থেকে অর্ডার করতে চাই।', 'Assalamu alaikum, I would like to order from NOORIYAH.'), '', ...lines.map(row), '',
        sum ? line(t('পণ্যের দাম', 'Subtotal'), taka(sum) + (open ? t(` (আরও ${bn(open)}টি পণ্যের দাম বাকি)`, ` (price pending for ${open} more)`) : '')) : '',
        line(`${t('ডেলিভারি', 'Delivery')} (${area})`, ship ? taka(ship) : t('ফ্রি', 'Free')), sum && !open ? line(t('মোট', 'Total'), taka(sum + ship)) : '',
        '', line(t('নাম', 'Name'), val('name')), line(t('ফোন', 'Phone'), digits(val('phone'))), line(t('ঠিকানা', 'Address'), val('address')),
        line(t('পেমেন্ট', 'Payment'), $('input[name="pay"]:checked', form).nextElementSibling.textContent), val('note') ? line(t('নোট', 'Note'), val('note')) : '',
      ].filter((x, i, a) => x || a[i - 1]).join('\n');
    };
    const sync = () => { link.href = `${WA}?text=${encodeURIComponent(message())}`; };
    const draw = () => {
      const { lines } = money();
      $('#full').hidden = !lines.length;
      $('#empty').hidden = lines.length > 0;
      $('#lines').replaceChildren(...lines.map((l) => {
        const p = P[l.s];
        const ask = t('দাম জানাব', 'Price on request');
        const set = (q) => { const all = read(); const x = all.find((y) => y.s === l.s && y.z === l.z); x.q = q; write(all); l.q = q; total(); sumEl.textContent = priceOf(l) ? taka(priceOf(l) * q) : ask; };
        const sumEl = el('span', { className: 'sum', textContent: priceOf(l) ? taka(priceOf(l) * l.q) : ask });
        const drop = el('button', { type: 'button', className: 'drop' }, icon('trash'));
        drop.setAttribute('aria-label', t(`${p.n} বাদ দিন`, `Remove ${p.en}`));
        drop.addEventListener('click', () => { write(read().filter((y) => !(y.s === l.s && y.z === l.z))); draw(); say(t(`${p.n} বাদ দেওয়া হয়েছে`, `${p.en} removed`)); });
        return el('li', { className: 'line' }, pic(p, sizeOf(l).img),
          el('div', {}, el('b', {}, el('a', { href: `${l.s}.html`, textContent: nameOf(p) })), el('span', { className: 'meta', textContent: sizeName(p, l.z) }),
            el('div', { className: 'row' }, stepper(l.q, set, t(`${p.n} কয়টি`, `Quantity of ${p.en}`)), drop)),
          sumEl);
      }));
      total();
    };
    const total = () => {
        const m = money();
        const later = t('জানিয়ে দেব', 'We will tell you');
        $('#sum').textContent = m.sum ? taka(m.sum) : later;
        $('#open-note').hidden = !m.open;
        $('#open-n').textContent = bn(m.open);
        $('#where').textContent = m.area;
        $('#ship').textContent = m.ship ? taka(m.ship) : t('ফ্রি', 'Free');
        $('#all').textContent = m.sum ? taka(m.sum + m.ship) : later;
        sync();
    };
    const rules = {
      name: () => (val('name').length > 1 ? '' : t('আপনার নামটা লিখুন।', 'Please write your name.')),
      phone: () => (/^01[3-9]\d{8}$/.test(digits(val('phone'))) ? '' : t('১১ সংখ্যার মোবাইল নম্বর লিখুন, যেমন 01712 345678।', 'Write an 11-digit mobile number, such as 01712 345678.')),
      address: () => (val('address').length > 9 ? '' : t('জেলা, থানা আর বাসা বা গ্রামের নাম লিখুন।', 'Write the district, thana and house or village.')),
    };
    const check = (n) => {
      const bad = rules[n]();
      const f = form.elements[n];
      f.setAttribute('aria-invalid', !!bad);
      $(`#${n}-err`).textContent = bad;
      return !bad;
    };
    form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name); total(); });
    form.addEventListener('focusout', (e) => { if (rules[e.target.name] && e.target.value) check(e.target.name); });
    const guard = (e) => {
      const bad = Object.keys(rules).filter((n) => !check(n));
      if (!bad.length) return true;
      e.preventDefault();
      form.elements[bad[0]].focus();
      return false;
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); if (guard(e)) link.click(); });
    link.addEventListener('click', (e) => {
      if (!guard(e)) return;
      sync();
      $('#sent').textContent = t('WhatsApp-এ মেসেজটা লেখা আছে, Send চাপলে আমরা পাব। তারপর ফোন বা WhatsApp-এ অর্ডার নিশ্চিত করব।', 'The message is ready in WhatsApp. Press Send and we will get it, then confirm the order by phone or WhatsApp.');
    });
    $('#copy').addEventListener('click', async (e) => {
      if (!guard(e)) return;
      const text = message();
      try {
        await navigator.clipboard.writeText(text);
        $('#sent').textContent = t('মেসেজ কপি হয়েছে। Messenger বা SMS-এ পেস্ট করে পাঠান।', 'Message copied. Paste it into Messenger or SMS and send.');
      } catch {
        const box = $('#plain');
        box.hidden = false;
        box.value = text;
        box.select();
        $('#sent').textContent = t('নিচের লেখাটা কপি করে পাঠান।', 'Copy the text below and send it.');
      }
    });
    draw();
  }

  paintCount();
  addEventListener('storage', (e) => { if (e.key === KEY) paintCount(); });
  addEventListener('pageshow', (e) => { if (e.persisted) paintCount(); });
}
