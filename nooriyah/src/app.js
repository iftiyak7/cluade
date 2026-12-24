// NOORIYAH দোকানের সব ইন্টারঅ্যাকশন: ব্যাগ, খোঁজা, তাক বদলানো, WhatsApp অর্ডার।
// পণ্যের তালিকা products.js থেকে আসে (window.NR), যেটা build.mjs বানায়।
{
  const { products: P, wa: WA } = window.NR;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const bn = (n) => Number(n).toLocaleString('en-IN').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const taka = (n) => `৳${bn(n)}`;
  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const icon = (name) => {
    const t = document.createElement('template');
    t.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${window.NR.icons[name]}</svg>`;
    return t.content.firstChild;
  };

  // ── ব্যাগ ──────────────────────────────────
  const KEY = 'nooriyah-bag-v1';
  let memory = [];
  const read = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      memory = Array.isArray(raw) ? raw : [];
    } catch { /* ব্যক্তিগত মোডে localStorage নাও থাকতে পারে */ }
    return memory.filter((l) => P[l.s] && P[l.s].stock !== false && P[l.s].sizes.some(([z]) => z === l.z) && l.q > 0);
  };
  const write = (lines) => {
    memory = lines;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* পেজ বদলালে ব্যাগ থাকবে না */ }
    paintCount();
  };
  const priceOf = (l) => (P[l.s].sizes.find(([z]) => z === l.z) || [])[1];
  const addLine = (s, z, q = 1) => {
    const lines = read();
    const same = lines.find((l) => l.s === s && l.z === z);
    if (same) same.q = Math.min(99, same.q + q); else lines.push({ s, z, q });
    write(lines);
  };
  const paintCount = () => {
    const n = read().reduce((a, l) => a + l.q, 0);
    $$('[data-count]').forEach((c) => { c.textContent = bn(n); c.dataset.n = n; });
    $$('[data-bag-link]').forEach((a) => a.setAttribute('aria-label', n ? `ব্যাগ, ${bn(n)}টি পণ্য` : 'ব্যাগ, খালি'));
  };
  const say = (text) => { const s = $('#say'); if (s) { s.textContent = ''; requestAnimationFrame(() => { s.textContent = text; }); } };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    addLine(b.dataset.add, b.dataset.size);
    b.classList.add('done');
    say(`${P[b.dataset.add].n}, ${b.dataset.size} ব্যাগে রাখা হয়েছে`);
    clearTimeout(b.t);
    b.t = setTimeout(() => b.classList.remove('done'), 1600);
  });

  // ── হোমের তাক ─────────────────────────────
  const tabs = $$('[role="tab"]');
  const showShelf = (id, focus) => {
    const tab = tabs.find((t) => t.dataset.cat === id);
    if (!tab) return false;
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
    });
    const panel = $(`#${tab.getAttribute('aria-controls')}`);
    panel.classList.remove('swap');
    void panel.offsetWidth;
    panel.classList.add('swap');
    tab.closest('[data-wall]').dataset.wall = tab.dataset.wall;
    tab.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (focus) tab.focus();
    $$('.shelf-label').forEach((a) => a.setAttribute('aria-current', a.dataset.cat === id));
    return true;
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showShelf(t.dataset.cat));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      showShelf(tabs[(to + tabs.length) % tabs.length].dataset.cat, true);
    });
  });
  $$('.shelf-label').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || !showShelf(a.dataset.cat)) return;
    e.preventDefault();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('#shelf').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }));

  // ── দোকান পেজ: কোন তাকে আছি ────────────────
  const cats = $$('.catbar a');
  if (cats.length && 'IntersectionObserver' in window) {
    const mark = (id) => cats.forEach((a) => {
      const on = a.hash === `#${id}`;
      if (on === (a.getAttribute('aria-current') === 'true')) return;
      a.setAttribute('aria-current', on);
      if (on) a.parentElement.scrollTo({ left: a.offsetLeft - a.parentElement.clientWidth / 2 + a.clientWidth / 2 });
    });
    const watch = new IntersectionObserver((es) => es.forEach((x) => x.isIntersecting && mark(x.target.id)), { rootMargin: '-35% 0px -60% 0px' });
    $$('.wall-sec').forEach((s) => watch.observe(s));
  }

  // ── খোঁজা: বাংলা, English বা Banglish ─────────
  const search = $('#search');
  const norm = (s) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  const index = Object.entries(P).map(([s, p]) => ({ s, p, text: norm(`${p.n} ${p.en} ${p.f} ${p.cn}`) }));
  // "shorishar" আর "sorisar" যেন একই জিনিস খোঁজে
  const loose = (s) => s.replace(/sh/g, 's').replace(/ch|c/g, 'k').replace(/[aeiou]/g, '').replace(/h/g, '').replace(/(.)\1+/g, '$1');
  const find = (q) => {
    const words = norm(q).split(' ').filter(Boolean);
    if (!words.length) return index;
    const hit = index.filter((x) => words.every((w) => x.text.includes(w)));
    if (hit.length) return hit;
    return index.filter((x) => {
      const t = x.text.split(' ').map(loose);
      return words.every((w) => {
        const l = loose(w);
        // "fuler" লিখলেও যেন "ful" মেলে
        return l.length > 1 && t.some((y) => y.startsWith(l) || (y.length > 1 && l.startsWith(y) && l.length - y.length < 2));
      });
    });
  };
  const pic = (p) => {
    const box = el('span', { className: 'pic' });
    box.dataset.wall = p.wall;
    box.append(p.img ? el('img', { src: `img/${p.img}.webp`, alt: '', loading: 'lazy' }) : el('span', { textContent: p.n.split(' ')[0] }));
    return box;
  };
  const from = (p) => {
    const known = p.sizes.map(([, t]) => t).filter(Boolean);
    if (p.range) return `${taka(p.range[0])} থেকে`;
    if (!known.length) return p.stock === false ? '' : 'দাম জেনে নিন';
    return known.length > 1 || p.sizes.length > 1 ? `${taka(Math.min(...known))} থেকে` : taka(known[0]);
  };
  const paintHits = () => {
    const q = $('#q').value;
    const hits = find(q);
    $('#hits').replaceChildren(...hits.map(({ s, p }) => el('li', {}, el('a', { href: `${s}.html` },
      pic(p),
      el('span', {}, el('b', { textContent: p.n }), el('i', { textContent: p.stock === false ? 'এখন স্টকে নেই' : p.cn })),
      el('span', { className: 'hp', textContent: from(p) })))));
    $('#nohit').hidden = hits.length > 0;
    $('#hit-count').textContent = q ? `${bn(hits.length)}টি পণ্য পাওয়া গেছে` : '';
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
    const box = el('div', { className: 'qty' }, btn(-1, 'একটা কমান', 'minus'), out, btn(1, 'একটা বাড়ান', 'plus'));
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
    const size = () => $('input[name="size"]:checked', buy)?.value ?? p.sizes[0][0];
    const paint = () => {
      const z = size();
      const [, price, was] = p.sizes.find(([l]) => l === z);
      const now = $('.now', buy);
      if (price) {
        const line = el('p', { className: 'price' }, taka(price * q));
        if (was) line.append(' ', el('s', { textContent: taka(was * q) }));
        line.append(el('small', { textContent: q > 1 ? `${z}, ${bn(q)}টি, প্রতিটি ${taka(price)}` : z }));
        now.replaceChildren(line);
      } else if (p.range) {
        now.replaceChildren(el('p', { className: 'price' }, `${taka(p.range[0])} থেকে ${taka(p.range[1])}`, el('small', { textContent: 'সাইজ অনুযায়ী দাম, অর্ডারের সময় জানিয়ে দেব' })));
      } else {
        now.replaceChildren(el('p', { className: 'ask' }, `${z}: দাম WhatsApp-এ জানিয়ে দেব`));
      }
      const wa = $('[data-wa-one]', buy);
      if (wa) wa.href = `${WA}?text=${encodeURIComponent(`আসসালামু আলাইকুম, ${p.n} (${z}) ${bn(q)}টি নিতে চাই।`)}`;
    };
    $('[data-qty]', buy)?.replaceWith(stepper(1, (n) => { q = n; paint(); }, 'পরিমাণ'));
    $$('input[name="size"]', buy).forEach((i) => i.addEventListener('change', paint));
    $('[data-put]', buy)?.addEventListener('click', () => {
      addLine(slug, size(), q);
      $('.said', buy).replaceChildren('ব্যাগে রাখা হয়েছে। ', el('a', { href: 'bag.html', textContent: 'ব্যাগ দেখুন' }));
    });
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
      return { lines, sum: lines.reduce((a, l) => a + (priceOf(l) || 0) * l.q, 0), open: lines.filter((l) => !priceOf(l)).length };
    };
    const message = () => {
      const { lines, sum, open } = money();
      const row = (l, i) => `${bn(i + 1)}. ${P[l.s].n}, ${l.z} × ${bn(l.q)}${priceOf(l) ? ` = ${taka(priceOf(l) * l.q)}` : ' (দাম জানাবেন)'}`;
      return ['আসসালামু আলাইকুম, NOORIYAH থেকে অর্ডার করতে চাই।', '', ...lines.map(row), '',
        sum ? `পণ্যের দাম: ${taka(sum)}${open ? ` (আরও ${bn(open)}টি পণ্যের দাম বাকি)` : ''}` : '',
        '', `নাম: ${val('name')}`, `ফোন: ${digits(val('phone'))}`, `ঠিকানা: ${val('address')}`,
        `পেমেন্ট: ${form.elements.pay.value}`, val('note') ? `নোট: ${val('note')}` : '',
      ].filter((x, i, a) => x || a[i - 1]).join('\n');
    };
    const sync = () => { link.href = `${WA}?text=${encodeURIComponent(message())}`; };
    const draw = () => {
      const { lines, sum, open } = money();
      $('#full').hidden = !lines.length;
      $('#empty').hidden = lines.length > 0;
      $('#lines').replaceChildren(...lines.map((l) => {
        const p = P[l.s];
        const set = (q) => { const all = read(); const x = all.find((y) => y.s === l.s && y.z === l.z); x.q = q; write(all); l.q = q; total(); sumEl.textContent = priceOf(l) ? taka(priceOf(l) * q) : 'দাম জানাব'; };
        const sumEl = el('span', { className: 'sum', textContent: priceOf(l) ? taka(priceOf(l) * l.q) : 'দাম জানাব' });
        const drop = el('button', { type: 'button', className: 'drop' }, icon('trash'));
        drop.setAttribute('aria-label', `${p.n} বাদ দিন`);
        drop.addEventListener('click', () => { write(read().filter((y) => !(y.s === l.s && y.z === l.z))); draw(); say(`${p.n} বাদ দেওয়া হয়েছে`); });
        return el('li', { className: 'line' }, pic(p),
          el('div', {}, el('b', {}, el('a', { href: `${l.s}.html`, textContent: p.n })), el('span', { className: 'meta', textContent: l.z }),
            el('div', { className: 'row' }, stepper(l.q, set, `${p.n} কয়টি`), drop)),
          sumEl);
      }));
      const total = () => {
        const m = money();
        $('#sum').textContent = m.sum ? taka(m.sum) : 'জানিয়ে দেব';
        $('#open-note').hidden = !m.open;
        $('#open-n').textContent = bn(m.open);
        sync();
      };
      total();
    };
    const rules = {
      name: () => (val('name').length > 1 ? '' : 'আপনার নামটা লিখুন।'),
      phone: () => (/^01[3-9]\d{8}$/.test(digits(val('phone'))) ? '' : '১১ সংখ্যার মোবাইল নম্বর লিখুন, যেমন 01712 345678।'),
      address: () => (val('address').length > 9 ? '' : 'জেলা, থানা আর বাসা বা গ্রামের নাম লিখুন।'),
    };
    const check = (n) => {
      const bad = rules[n]();
      const f = form.elements[n];
      f.setAttribute('aria-invalid', !!bad);
      $(`#${n}-err`).textContent = bad;
      return !bad;
    };
    form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name); sync(); });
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
      $('#sent').textContent = 'WhatsApp-এ মেসেজটা লেখা আছে, Send চাপলে আমরা পাব। তারপর ফোন বা WhatsApp-এ অর্ডার নিশ্চিত করব।';
    });
    $('#copy').addEventListener('click', async (e) => {
      if (!guard(e)) return;
      const text = message();
      try {
        await navigator.clipboard.writeText(text);
        $('#sent').textContent = `মেসেজ কপি হয়েছে। Messenger বা SMS-এ পেস্ট করে পাঠান।`;
      } catch {
        const box = $('#plain');
        box.hidden = false;
        box.value = text;
        box.select();
        $('#sent').textContent = 'নিচের লেখাটা কপি করে পাঠান।';
      }
    });
    draw();
  }

  paintCount();
  addEventListener('storage', (e) => { if (e.key === KEY) paintCount(); });
  addEventListener('pageshow', (e) => { if (e.persisted) paintCount(); });
}
