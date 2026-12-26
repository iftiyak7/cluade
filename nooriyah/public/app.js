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

  // @shared top: WordPress থিমও এই অংশটা নেয়
  // ── উপরের বার: নিচে নামলে সরে যায়, একটু উপরে টানলে বা শুরুতে ফিরলে আসে ──
  const head = $('.top');
  if (head) {
    const away = (x) => document.documentElement.classList.toggle('top-off', x);
    let last = scrollY; let turn = last;
    addEventListener('scroll', () => {
      // iPhone-এ শুরুতে আর শেষে পেজ একটু লাফায়, সেটা "উল্টো দিকে টানা" না
      const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
      if ((y - last) * (last - turn) < 0) turn = last;
      last = y;
      if (y < 130) away(false);
      else if (Math.abs(y - turn) > 10) away(y > turn);
    }, { passive: true });
    // Tab চেপে ভেতরে এলে লুকানো থাকে না
    head.addEventListener('focusin', () => away(false));
    // পেজের ভেতরের লিংকে (যেমন দোকানের ক্যাটাগরি) লাফ দেওয়ার আগেই ঠিক হয়, তাতে শিরোনামের উপরে ফাঁকা থাকে না
    addEventListener('click', (e) => {
      const id = e.target.closest?.('a[href^="#"]')?.hash.slice(1);
      const y = id && document.getElementById(decodeURIComponent(id))?.getBoundingClientRect().top;
      if (y) away(y > 200 && scrollY + y > 400);
    });
  }
  // @end

  // @shared jar: WordPress থিমও এই অংশটা নেয়
  // ── পাশের ভাসমান ব্যাগ: ফোনে পাতা, কম্পিউটারে বয়াম। সবসময় এক জায়গায় থাকে, ব্যাগ খালি থাকলেও ──
  const jar = $('[data-jar]');
  const paintJar = (n, sum) => {
    if (!jar) return;
    $('[data-jar-n]', jar).textContent = n ? t(`${bn(n)}টি`, `${n} pc${n > 1 ? 's' : ''}`) : t('ব্যাগ', 'Cart');
    $('[data-jar-sum]', jar).textContent = n ? (sum ? taka(sum) : t('দেখুন', 'View')) : t('খালি', 'Empty');
    jar.style.setProperty('--full', n ? Math.min(94, 26 + n * 12) : 0);
    jar.dataset.leaves = n > 5 ? 3 : n > 2 ? 2 : 1;
    jar.classList.toggle('long', sum > 9999);
  };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onScreen = (x) => { const r = x?.getBoundingClientRect(); return !!r?.width && r.bottom > 0 && r.top < innerHeight; };
  /** ব্যাগটা এখন পর্দার কোথায়: পাশের ব্যাগ, সেটা না থাকলে উপরের বা নিচের বারের ব্যাগ। */
  const nest = () => [jar, ...$$('[data-bag-link]')].find(onScreen);
  /**
   * পণ্যের ছবি Mac-এর জানালার মতো সরু হয়ে ব্যাগে ঢোকে। ছবিটা ফালি ফালি: ব্যাগের দিকের ফালি আগে যায়, বাকিরা পেছনে টান খেয়ে আসে।
   * শুধু transform বদলায়, তাই পুরোনো ফোনেও আটকায় না। ছবিটা ব্যাগে নামলে Promise শেষ হয়।
   */
  const dropIn = (from, into = nest(), room = document.body) => {
    const tile = $('.cpic', from.closest('.card, .bag-more li') || document.createElement('i')) || $('.prod-wall');
    const img = tile && $('img', tile);
    if (!into || !img?.complete || calm()) return Promise.resolve();
    if (into === jar) { jar.classList.remove('catch'); void jar.offsetWidth; jar.classList.add('catch'); }
    const a = tile.getBoundingClientRect(); const skin = getComputedStyle(tile);
    const i = img.getBoundingClientRect(); const fit = getComputedStyle(img);
    // ছবিটা পর্দার বাইরে থাকলে (নিচের বার থেকে রাখলে) বোতামের জায়গা থেকেই ছোট হয়ে শুরু
    const start = [tile, from, $('[data-buy-now]')].find(onScreen) || from;
    const k = Math.min(1, (start === tile ? 340 : 120) / Math.max(a.width, a.height));
    const s = start.getBoundingClientRect(); const z = ((into === jar && $$('.jar-lid', jar).find(onScreen)) || into).getBoundingClientRect();
    const w = a.width * k; const h = a.height * k;
    const x = s.left + (s.width - w) / 2; const y = start === tile ? s.top + (s.height - h) / 2 : Math.min(s.top + (s.height - h) / 2, innerHeight - h - 8);
    const tx = z.left + z.width / 2; const ty = z.top + z.height / 2;
    const tall = Math.abs(ty - y - h / 2) > Math.abs(tx - x - w / 2);
    // যেদিকে যাচ্ছে সেদিকের শুরু, লম্বা আর শেষ, তারপর তার আড়াআড়ি
    const [a0, long, a1, b0, wide, b1] = tall ? [y, h, ty, x, w, tx] : [x, w, tx, y, h, ty];
    const ahead = a1 > a0 + long / 2;
    const [tail, head] = ahead ? [a0, a0 + long] : [a0 + long, a0];
    const N = 36; const part = long / N;
    const soft = (p) => { const c = Math.min(1, Math.max(0, p)); return c * c * (3 - 2 * c); };
    /** সামনের মাথা আগে ব্যাগে পৌঁছায়, তাতে একটা চোঙা হয়, তারপর পেছনটা সেই চোঙা দিয়ে পিছলে ঢোকে। j নম্বর দাগের জায়গা, মাঝখান আর কতটা সরু। */
    const at = (j, time) => {
      const reach = soft(time / 0.5);
      const last = tail + (a1 - tail) * Math.max(0, (time - 0.22) / 0.78) ** 2.2;
      const u = last + (head + (a1 - head) * reach - last) * (ahead ? j / N : 1 - j / N);
      const q = reach * soft((u - tail) / (a1 - tail));
      const mid = b0 + wide / 2;
      return [u, mid + (b1 - mid) * q, 1 + (Math.min(1, 28 / wide) - 1) * q];
    };
    const box = el('div', { className: 'fly' });
    const runs = Array.from({ length: N }, (_, j) => {
      const pic = el('img', { src: img.currentSrc || img.src, alt: '', decoding: 'sync' });
      Object.assign(pic.style, { left: `${(i.left - a.left) * k}px`, top: `${(i.top - a.top) * k}px`, width: `${i.width * k}px`, height: `${i.height * k}px`, objectFit: fit.objectFit, objectPosition: fit.objectPosition });
      const sheet = el('div', {}, pic);
      Object.assign(sheet.style, { width: `${w}px`, height: `${h}px`, background: `${skin.backgroundImage} ${skin.backgroundColor}`, borderRadius: skin.borderRadius, [tall ? 'top' : 'left']: `${-part * j}px` });
      const strip = el('div', {}, sheet);
      Object.assign(strip.style, { left: `${tall ? x : x + part * j}px`, top: `${tall ? y + part * j : y}px`, width: `${tall ? w : part + 0.7}px`, height: `${tall ? part + 0.7 : h}px` });
      box.append(strip);
      return [strip, Array.from({ length: 25 }, (__, n) => {
        const [one, mid1] = at(j, n / 24); const [, , thin] = at(j + 0.5, n / 24); const [two, mid2] = at(j + 1, n / 24);
        const along = one - a0 - part * j; const across = mid1 - (wide * thin) / 2 - b0; const len = Math.max(0.05, (two - one) / part); const lean = (mid2 - mid1) / part;
        return { transform: `matrix(${tall ? [thin, 0, lean, len, across, along] : [len, lean, 0, thin, along, across]})` };
      })];
    });
    room.append(box);
    // তাকের ছবিটা একটু পরে আবার ভেসে ওঠে, নইলে উড়ন্ত ছবির নিচ দিয়ে দেখা যেত
    img.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], 1000);
    return Promise.all(runs.map(([strip, steps]) => strip.animate(steps, { duration: 680, fill: 'both' }).finished)).catch(() => {}).then(() => box.remove());
  };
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
  // @shared find: WordPress থিমও এই অংশটা নেয়, আর server-এর একই নিয়ম wordpress/theme/inc/search.php-তে। একটা বদলালে অন্যটাও।
  // ── খোঁজা: বাংলা, English বা Banglish, কাছাকাছি বানানেও ──
  const UNITS = { kg: 'কেজি', kgs: 'কেজি', kilo: 'কেজি', কেজী: 'কেজি', কিলো: 'কেজি', g: 'গ্রাম', gm: 'গ্রাম', gms: 'গ্রাম', gram: 'গ্রাম', grams: 'গ্রাম', l: 'লিটার', ltr: 'লিটার', liter: 'লিটার', litre: 'লিটার', ml: 'মিলি' };
  /** সব লেখা এক ছাঁচে: ছোট হাতের, বাংলা সংখ্যা ইংরেজিতে, "৫০০gm" হয়ে যায় "500 গ্রাম"। */
  const norm = (s) => String(s).toLowerCase().normalize('NFC').replace(/[\u200b-\u200d\u0981]/g, '')
    .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/(\d)(?=[^\d\s])/g, '$1 ').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(' ').map((w) => UNITS[w] || w).join(' ');
  const SOUND = { ক: 'k', খ: 'k', গ: 'g', ঘ: 'g', ঙ: 'n', 'ং': 'n', চ: 's', ছ: 's', জ: 'j', ঝ: 'j', য: 'j', ঞ: 'n', ট: 't', ঠ: 't', ড: 'd', ঢ: 'd', ণ: 'n', ত: 't', থ: 't', দ: 'd', ধ: 'd', ন: 'n', প: 'p', ফ: 'f', ব: 'b', ভ: 'b', ম: 'm', র: 'r', ল: 'l', শ: 's', ষ: 's', স: 's', হ: 'h', ৎ: 't' };
  const VOWEL = { অ: 'a', আ: 'a', 'া': 'a', ও: 'a', '\u09cb': 'a', ঔ: 'a', '\u09cc': 'a', এ: 'e', 'ে': 'e', ঐ: 'ai', 'ৈ': 'ai', ই: 'i', ঈ: 'i', 'ি': 'i', 'ী': 'i', উ: 'u', ঊ: 'u', 'ু': 'u', 'ূ': 'u', ঋ: 'ri', 'ৃ': 'ri' };
  /** শব্দটা শুনতে কেমন: "মধু", "modhu" আর "madhu" তিনটাই "madu"। */
  const sound = (w) => {
    let out = '';
    if (/[\u0980-\u09ff]/.test(w)) {
      const c = [...w.replace(/ক্ষ/g, 'খ').replace(/জ্ঞ/g, 'গ').replace(/[\u09a1\u09a2]\u09bc/g, 'র').replace(/\u09af\u09bc/g, '~')];
      c.forEach((x, i) => {
        const after = c[i - 1] === '্';
        if (VOWEL[x]) out += VOWEL[x];
        else if (SOUND[x] && !(after && (x === 'য' || (x === 'ব' && c[i - 2] !== 'ম')))) out += SOUND[x];
        else if (!SOUND[x]) { if (/[a-z0-9]/.test(x)) out += x; return; }
        // দুই ব্যঞ্জনের মাঝে যে "অ" লেখা হয় না সেটাও ধরা
        if (SOUND[x] && x !== 'ং' && x !== 'ৎ' && (SOUND[c[i + 1]] || c[i + 1] === '~')) out += 'a';
      });
    } else {
      out = w.replace(/tch/g, 'ch').replace(/[cs]h/g, 's').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/x/g, 'ks').replace(/z/g, 'j').replace(/v/g, 'b')
        .replace(/([bdgjklmnprst])h/g, '$1').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([aeiou])y/g, '$1').replace(/y/g, 'i').replace(/[ow]/g, 'a').replace(/^(.{3,})e$/, '$1');
    }
    return out.replace(/(.)\1+/g, '$1');
  };
  /** একটা লেখাকে আরেকটা বানাতে কয়টা অক্ষর বদলাতে হয় (পাশাপাশি দুটো উল্টে গেলে একটাই ধরে)। */
  const apart = (a, b) => {
    let two = []; let one = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
      }
      two = one; one = row;
    }
    return one[b.length];
  };
  const word = (r) => ({ r, v: sound(r) });
  // এগুলো পণ্যের নাম না, তাই অন্য শব্দ থাকলে বাদ যায়
  const SMALL = new Set('দাম price dam daam কত koto কিনব কিনবো কিনতে kinbo kinte চাই chai lagbe লাগবে order অর্ডার buy ভালো valo bhalo best এর er the of for in bd'.split(' '));
  /** দুটো শব্দ কতটা এক, ১০০-তে। w ক্রেতার লেখা, x পণ্যের। */
  const alike = (w, x) => {
    if (w.r === x.r) return 100;
    if (/^\d+$/.test(w.r)) return /^\d+$/.test(x.r) && x.r.startsWith(w.r) ? 40 : 0;
    const a = w.v; const b = x.v; const n = a.length;
    if (n > 1 && a === b) return 94;
    if (x.r.startsWith(w.r)) return 78;
    if (n > 2 && b.startsWith(a)) return 74;
    if (w.r.length > 3 && x.r.includes(w.r)) return 72;
    if (b.length > 2 && a.startsWith(b) && /^(e?r|ar|e|te|i|a|ta|ti|gula|e?s)$/.test(a.slice(b.length))) return 80;
    if (n > 1 && b.startsWith(a)) return 60;
    if (n > 2 && b.length > 2 && a[0] === b[0]) {
      const d = apart(a, b);
      const [p, q] = [a, b].map((s) => s[0] + s.slice(1).replace(/[aeiou]/g, ''));
      // ছোট শব্দে শুধু স্বরের ভুল মানা যায়, নইলে "fish" লিখলে "fig" আসত
      if (d === 1 && (n > 4 || p === q)) return n > 3 ? 60 : 40;
      if (d === 2 && n > 6) return 50;
      if (n > 4 && b.length > n && apart(a, b.slice(0, n)) === 1) return 50;
      if (p.length > 2 && p === q) return 50;
    }
    return 0;
  };
  /** একটা পণ্য কোন কোন শব্দে মেলে: নাম আগে, তারপর তাকের নাম আর বাড়তি শব্দ। */
  const terms = (name, more, shelf) => {
    const n = norm(name).split(' '); const seen = new Set(n);
    // "কাঠ বাদাম" আর "কাঠবাদাম" যেন একই থাকে
    const pairs = n.slice(1).map((w, i) => n[i] + w).filter((w) => !/\d/.test(w));
    const rest = (s) => norm(s).split(' ').filter((w) => w && !seen.has(w) && seen.add(w));
    return { size: n.length, list: [...n.map((w) => [word(w), 1]), ...pairs.map((w) => [word(w), 0.97]), ...rest(more).map((w) => [word(w), 0.9]), ...rest(shelf).map((w) => [word(w), 0.88])] };
  };
  const find = (q, index) => {
    const all = [...new Set(norm(q).split(' '))].filter(Boolean);
    const main = all.filter((w) => !SMALL.has(w) && (w.length > 1 || /\d/.test(w)));
    const words = (main.length ? main : all).slice(0, 8).map(word);
    const table = index.map((x) => words.map((w) => x.terms.list.reduce((top, [k, weight]) => Math.max(top, alike(w, k) * weight), 0)));
    // কোনো পণ্যেই নেই এমন শব্দ ("কিনব", "দাম") বাদ দিয়ে বাকিগুলো দিয়ে খোঁজা
    const use = words.map((_, i) => i).filter((i) => table.some((row) => row[i]));
    if (!use.length) return [];
    const rows = index.map((x, at) => {
      const got = use.map((i) => table[at][i]).filter(Boolean);
      return { x, at, n: got.length, score: got.length ? (got.reduce((s, v) => s + v, 0) / got.length + Math.min(...got)) / 2 : 0 };
    });
    const most = Math.max(...rows.map((r) => r.n));
    const best = Math.max(...rows.filter((r) => r.n === most).map((r) => r.score));
    return rows.filter((r) => r.n === most && r.score >= best * 0.84).sort((a, b) => !!a.x.gone - !!b.x.gone || (b.score - b.x.terms.size / 5) - (a.score - a.x.terms.size / 5) || a.at - b.at).map((r) => r.x);
  };
  // ── শেষ ৩টা খোঁজা: শুধু ক্রেতার নিজের ফোনেই থাকে ──
  const PAST = 'nooriyah-search';
  const past = () => { try { return JSON.parse(localStorage.getItem(PAST) || '[]').filter((x) => typeof x === 'string').slice(0, 3); } catch { return []; } };
  const keepPast = (list) => { try { localStorage.setItem(PAST, JSON.stringify(list.slice(0, 3))); } catch { /* ব্যক্তিগত মোডে জমা থাকে না */ } };
  const searched = (q) => {
    const s = q.trim().replace(/\s+/g, ' ').slice(0, 60);
    // "mod" লেখার পরে "modhu" লিখলে দুটোই রাখার মানে নেই
    if (s.length > 1) keepPast([s, ...past().filter((x) => !norm(s).startsWith(norm(x)))]);
  };
  const paintPast = () => {
    const list = $('#q').value.trim() ? [] : past();
    $('#past').hidden = !list.length;
    $('#past ul').replaceChildren(...list.map((s) => el('li', {}, el('button', { type: 'button', textContent: s }))));
  };
  $('#past')?.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const forget = 'forget' in b.dataset;
    if (forget) keepPast([]); else $('#q').value = b.textContent;
    paintHits();
    // ফোনে কীবোর্ড উঠে ফল ঢেকে দিত
    if (forget || !matchMedia('(pointer: coarse)').matches) $('#q').focus();
  });
  // @end
  const index = Object.entries(P).map(([s, p]) => ({ s, p, gone: p.stock === false, terms: terms(p.n, `${p.en} ${p.f}`, p.cn) }));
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
    const q = $('#q').value.trim();
    paintPast();
    const hits = q ? find(q, index) : [];
    $('#hits').replaceChildren(...hits.map(({ s, p }) => el('li', {}, el('a', { href: `${s}.html` },
      pic(p),
      el('span', {}, el('b', { textContent: nameOf(p) }), el('i', { textContent: p.stock === false ? t('এখন স্টকে নেই', 'Out of stock now') : t(p.cn, p.ce) })),
      el('span', { className: 'hp', textContent: from(p) })))));
    $('#nohit').hidden = !q || hits.length > 0;
    $('#hit-count').textContent = q ? t(`${bn(hits.length)}টি পণ্য পাওয়া গেছে`, `${hits.length} product${hits.length === 1 ? '' : 's'} found`) : '';
  };
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const d = $(`#${b.dataset.open}`);
    d.showModal();
    if (d === search) { $('#q').value = ''; paintHits(); $('#q').focus(); }
  }));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
  $('#q')?.addEventListener('input', paintHits);
  $('#hits')?.addEventListener('click', (e) => { if (e.target.closest('a')) searched($('#q').value); });
  search?.addEventListener('close', () => { if ($('#hits a')) searched($('#q').value); });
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
