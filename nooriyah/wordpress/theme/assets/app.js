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
  const side = $('#sidebag');
  const say = (text) => { const s = side?.open ? $('[data-say]', side) : $('#say'); s.textContent = ''; requestAnimationFrame(() => { s.textContent = text; }); };
  const jq = () => window.jQuery;

  // ── ব্যাগ: গোনা আর রাখা ─────────────────────
  const cookie = (n) => (document.cookie.match(new RegExp(`(?:^|; )${n}=([^;]*)`)) || [])[1] || '';
  const url = (name) => NR.ajax.replace('%%endpoint%%', name);
  const KEY = 'nooriyah-bag';
  // @use top
  // @use jar
  // ── আর কত কিনলে ডেলিভারি ফ্রি (inc/freeship.php) ──
  // পণ্যের পেজে (data-one) যেটা দেখছেন সেটা নিলে কোথায় পৌঁছাবেন তা-ও ধরে
  let worth = 0; let extra = 0;
  const paintRoads = () => $$('[data-road]').forEach((road) => {
    // বন্ধ ব্যাগের পথটা খোলার পরে আঁকা হয়, তাতে গাড়ির এগোনোটা চোখে পড়ে
    if (road.closest('dialog:not([open])')) return;
    const more = 'one' in road.dataset ? extra : 0;
    const all = worth + more;
    const stops = $$('li', road).map((li) => ({ li, at: Number(li.dataset.at), to: li.dataset.to, x: Number(li.style.getPropertyValue('--at')) }));
    const n = stops.findIndex((s) => all < s.at);
    const next = stops[n]; const got = stops.filter((s) => all >= s.at).pop(); const from = got ? { at: got.at, x: got.x + 0.09 } : { at: 0, x: 0 }; // সীমা পেরোলে গাড়ি ঘরটার একটু সামনে, নইলে টিক চিহ্ন ঢাকা পড়ত
    road.style.setProperty('--go', next ? from.x + ((next.x - from.x) * (all - from.at)) / (next.at - from.at) : 1);
    stops.forEach((s) => s.li.classList.toggle('got', all >= s.at));
    const p = $('p', road);
    road.words ??= p.textContent;
    if (!all) { p.textContent = road.words; return; }
    const left = next && el('b', { textContent: taka(next.at - all) });
    const now = got && worth < got.at;
    const free = got && t(`${now ? 'এটা নিলেই ' : ''}${got.to} ডেলিভারি ফ্রি${next ? '। ' : ''}`, `${now ? 'With this, free' : 'Free'} delivery ${got.to}${next ? '. ' : ''}`);
    if (!next) p.replaceChildren(free);
    else if (got) p.replaceChildren(free, ...(EN ? [left, ` more for ${next.to}`] : ['আর ', left, ` কিনলে ${next.to} ফ্রি`]));
    else p.replaceChildren(...(EN ? [more ? 'With this, ' : '', left, ` more for free delivery ${next.to}`] : [more ? 'এটা নিলে আর ' : 'আর ', left, ` কিনলেই ${next.to} ডেলিভারি ফ্রি`]));
  });
  const paintCount = (n, sum = 0) => {
    worth = Number(sum) || 0;
    paintRoads();
    $$('.nr-count').forEach((c) => { c.textContent = bn(n); c.dataset.n = n; c.dataset.sum = sum; });
    paintJar(n, sum);
    const many = side && $('[data-bag-n]', side);
    if (many) { many.textContent = t(`${bn(n)}টি`, bn(n)); many.hidden = !n; }
    // ব্যাগে কিছু থাকলে সোজা অর্ডারের পেজে, মাঝের redirect-টুকুও লাগে না
    if (NR.order) $$('[data-bag-link]').forEach((a) => { a.href = n ? NR.order : NR.cart; });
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
    bag?.dress();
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

  // ── পাশের ব্যাগ (inc/sidebag.php) ──
  // পেজে সবসময় খালি ব্যাগ থাকে। ক্রেতার নিজেরটা খোলার সময় আসে, আর একই ব্যাগ হলে আগেরটাই চলে।
  const bag = side && (() => {
    const HOLD = 'nooriyah-side';
    const lang = EN ? 'en' : 'bn';
    const changes = new Map(); // যে বদল এখনো পাঠানো হয়নি: লাইন থেকে পরিমাণ
    let back = ''; let later = 0; let going = null; let loading = false; let good = '';
    let aim = null; let y = 0; let x = 0;
    const box = () => $('.nr-bag', side);
    const lines = () => $$('.nr-line', side);
    const line = (key) => lines().find((l) => l.dataset.key === key);
    const said = (text) => { const s = $('.bag-said', side); s.textContent = text; s.hidden = !text; };

    /** নতুন টুকরো বসার পরে: + − বোতাম, আগের জায়গায় scroll আর focus, আর পাঠানো বাকি থাকা বদলগুলো আবার দেখানো। */
    const dress = () => {
      const b = box();
      if (!b || b.dressed) return;
      b.dressed = true;
      good = b.outerHTML;
      if (b.dataset.hash) try { sessionStorage.setItem(HOLD, JSON.stringify([b.dataset.hash, lang, good])); } catch { /* জমা না থাকলে আবার আনে */ }
      changes.forEach((n, key) => {
        const l = line(key);
        if (l && n) $('.quantity input', l).value = n;
        else if (l) l.hidden = true;
      });
      steppers();
      $('.bag-scroll', b).scrollTop = y;
      const more = $('.bag-more ul', b);
      if (more) more.scrollLeft = x;
      if (side.open && !side.contains(document.activeElement.closest('#sidebag *'))) (aim?.() || $('[data-close]', side)).focus({ preventScroll: true });
      if (!changes.size && !back) aim = null;
    };
    const load = async () => {
      const b = box(); const hash = cookie('woocommerce_items_in_cart') ? cookie('woocommerce_cart_hash') : '';
      if (loading || going || later) return;
      if (b.dataset.lang === lang && b.dataset.hash === hash) { dress(); return; }
      try {
        const [h, l, html] = JSON.parse(sessionStorage.getItem(HOLD) || '[]');
        if (hash && h === hash && l === lang) { b.outerHTML = html; $('.nr-undo', side)?.remove(); dress(); return; }
      } catch { /* নিচে নতুন করে আনে */ }
      loading = true;
      side.dataset.wait = '';
      try { fill(await (await fetch(url('get_refreshed_fragments'), { method: 'POST' })).json()); } catch { if (side.open) location.href = NR.order || NR.cart; }
      loading = false;
      delete side.dataset.wait;
    };
    const send = async () => {
      clearTimeout(later); later = 0;
      while (going) await going;
      if (!changes.size && !back) return;
      const batch = new Map(changes);
      const data = new URLSearchParams([...batch].map(([key, n]) => [`nr_qty[${key}]`, n]));
      if (back) data.set('nr_back', back);
      back = '';
      box().dataset.busy = '';
      going = (async () => {
        try {
          const r = await fetch(url('nr_bag'), { method: 'POST', body: data, headers: { 'X-Requested-With': 'XMLHttpRequest' }, keepalive: true });
          const d = r.ok && await r.json();
          if (!d?.fragments) throw new Error();
          batch.forEach((n, key) => { if (changes.get(key) === n) changes.delete(key); });
          said('');
          fill(d);
        } catch {
          changes.clear();
          box().outerHTML = good;
          dress();
          said(t('বদলটা রাখা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করুন।', 'That change was not saved. Check your connection and try again.'));
        }
        going = null;
      })();
      await going;
    };
    const queue = (key, n, ms) => { changes.set(key, n); clearTimeout(later); later = setTimeout(send, ms); };

    side.addEventListener('scroll', (e) => { if (e.target.matches('.bag-scroll')) y = e.target.scrollTop; else if (e.target.matches('.bag-more ul')) x = e.target.scrollLeft; }, true);
    side.addEventListener('change', (e) => {
      const l = e.target.closest('.nr-line');
      if (l && e.target.matches('.quantity input')) queue(l.dataset.key, Number(e.target.value), 400);
    });
    side.addEventListener('click', async (e) => {
      const l = e.target.closest('.nr-line');
      const step = e.target.closest('.step button');
      if (step) { const k = l.dataset.key; const i = step === step.parentElement.lastElementChild ? 1 : 0; aim = () => $$('.step button', line(k) || side)[i]; }
      if (l && e.target.closest('.remove')) {
        e.preventDefault();
        l.hidden = true;
        aim = () => $('[data-back]', side);
        say(t('বাদ দেওয়া হয়েছে', 'Removed'));
        queue(l.dataset.key, 0, 0);
      }
      const undo = e.target.closest('[data-back]');
      if (undo) {
        const k = undo.dataset.back;
        changes.delete(k);
        back = k; undo.disabled = true;
        aim = () => line(k) && $('.step button', line(k));
        send();
      }
      const go = e.target.closest('[data-bag-go]');
      if (go && (changes.size || going) && !e.ctrlKey && !e.metaKey) {
        // এইমাত্র বদলানো পরিমাণটা আগে জমা হয়, তারপর অর্ডারের পেজ
        e.preventDefault();
        const { href } = go;
        go.classList.add('loading');
        await send();
        if (!$('.bag-said', side).textContent) location.href = href;
      }
    });
    // যেখানে চেপে খুলেছেন সেখান থেকেই বড় হয়, বন্ধ হলে সেখানেই গুটিয়ে যায়। সেটা পর্দায় না থাকলে ভাসমান ব্যাগে।
    let door = null;
    const aimDoor = () => {
      const z = (onScreen(door) ? door : nest())?.getBoundingClientRect();
      if (!z?.width) return;
      side.style.setProperty('--from-x', `${innerWidth - z.left - z.width / 2}px`);
      side.style.setProperty('--from-y', `${z.top + z.height / 2}px`);
    };
    // গুটানো পুরো শেষ হলে তবেই dialog বন্ধ হয়। আগে বন্ধ করলে অনেক ফোনে ব্যাগটা মাঝপথেই উধাও হতো।
    let end = 0;
    const shut = (how = 'small') => {
      if (!side.open || end) return;
      if (calm()) { side.close(); return; }
      if (how === 'small') aimDoor();
      side.classList.add('going', how);
      side.style.transform = '';
      end = setTimeout(() => side.close(), how === 'small' ? 390 : 310);
    };
    side.addEventListener('close', () => { clearTimeout(end); end = 0; side.classList.remove('going', 'gone', 'held', 'small'); side.style.transform = ''; });
    side.addEventListener('cancel', (e) => { if (e.target === side && !calm()) { e.preventDefault(); shut(); } });
    // আঙুল দিয়ে ডানে টানলে ব্যাগটা আঙুলের সাথে সরে, অর্ধেকের আগে ছাড়লে ফিরে আসে
    let grab = null;
    side.addEventListener('touchstart', (e) => { grab = e.touches.length === 1 && !end && !e.target.closest('.bag-more ul, input') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp } : null; }, { passive: true });
    side.addEventListener('touchmove', (e) => {
      if (!grab) return;
      const p = e.touches[0]; const dx = p.clientX - grab.x; const dy = Math.abs(p.clientY - grab.y);
      if (!grab.on) {
        if (dx < -10 || dy > Math.max(10, dx)) { grab = null; return; }
        if (dx < 10) return;
        grab.on = true;
        side.classList.add('held');
      }
      side.style.transform = `translateX(${Math.max(0, dx - 10)}px)`;
    }, { passive: true });
    const drop = (e) => {
      const g = grab; grab = null;
      if (!g?.on) return;
      const dx = e.changedTouches[0].clientX - g.x;
      side.classList.remove('held');
      if (e.type === 'touchend' && (dx > side.offsetWidth * 0.35 || (dx > 50 && dx / (e.timeStamp - g.t) > 0.45))) shut(calm() ? 'small' : 'gone');
      else side.style.transform = '';
    };
    side.addEventListener('touchend', drop, { passive: true });
    side.addEventListener('touchcancel', drop, { passive: true });
    addEventListener('pagehide', () => { if (later) send(); });
    addEventListener('pageshow', (e) => { if (e.persisted) { $('[data-bag-go]', side)?.classList.remove('loading'); if (side.open) load(); } });

    const open = (id, at) => {
      said('');
      if (id) y = 0;
      load();
      // কম্পিউটারে scrollbar সরে গেলে পেজ যেন পাশে না লাফায়
      if (!side.open) {
        door = at;
        aimDoor();
        document.documentElement.style.setProperty('--bar', `${innerWidth - document.documentElement.clientWidth}px`);
        side.classList.add('small');
        side.showModal();
        void side.offsetWidth;
        side.classList.remove('small');
        paintRoads();
      }
      const l = id && lines().find((o) => o.dataset.id === String(id));
      if (l) { l.classList.add('just'); l.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }
    };
    document.addEventListener('pointerover', (e) => { if (e.target.closest?.('[data-bag-link]')) load(); });
    document.addEventListener('click', (e) => {
      const at = e.target.closest('[data-bag-link]');
      if (!at || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      open(0, at);
    });
    return { open, shut, dress, auto: 'auto' in side.dataset };
  })();
  /** চাপার সাথে সাথেই ছবি রওনা দেয়, server-এর উত্তরের জন্য বসে থাকে না। ছবি নামার পরেও উত্তর না এলে ব্যাগটা Mac-এর Dock-এর মতো লাফায়। */
  const launch = (b) => {
    const inside = side?.open && side.contains(b);
    b.nest = inside ? $('[data-bag-n]:not([hidden])', side) || $('h2', side) : nest();
    b.flight = dropIn(b, b.nest, inside ? side : document.body).then(() => b.nest?.classList.toggle('hop', b.classList.contains('loading')));
  };
  /** ব্যাগ খোলা থাকলে নতুন লাইনটা দেখায়। বন্ধ থাকলে নিজে খোলে না, সেটিংয়ে চালু করলে তবেই খোলে। */
  const show = (b, id) => { if (bag?.auto || side?.contains(b)) setTimeout(() => bag.open(id, b.nest)); };
  count();
  addEventListener('pageshow', (e) => { if (e.persisted) count(); });

  // ── অর্ডার ট্র্যাক আর অভিযোগ (inc/track.php, inc/complaint.php) ──
  // এই ফোন থেকে করা শেষ কয়টা অর্ডার মনে রাখে, শুধু নম্বর আর লিংকের চাবি
  const MINE = 'nooriyah-orders';
  const mine = () => { try { return JSON.parse(localStorage.getItem(MINE)) || []; } catch { return []; } };
  const digits = (s) => (EN ? s : String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]));
  const keep = $('[data-keep]');
  if (keep) {
    const { keep: no, key, kind = 'ord' } = keep.dataset;
    try { localStorage.setItem(MINE, JSON.stringify([[no, key, kind], ...mine().filter((x) => x[0] !== no || x[2] !== kind)].slice(0, 6))); } catch { /* জমা না থাকলে নম্বর লিখেই দেখা যায় */ }
  }
  const kept = $('[data-kept]');
  if (kept?.hidden) {
    const { kept: of, now } = kept.dataset;
    const rows = mine().filter(([no, key, kind]) => kind === of && /^\w+$/.test(key) && no !== now).slice(0, of === 'no' ? 2 : 5);
    $('ul', kept).replaceChildren(...rows.map(([no, key]) => el('li', {}, el('a', { href: `?${of}=${encodeURIComponent(no)}&k=${key}` }, of === 'ord' ? t(`অর্ডার ${digits(no)}`, `Order ${no}`) : t(`অভিযোগ ${digits(no)}`, `Complaint ${no}`), icon('m9 18 6-6-6-6')))));
    kept.hidden = !rows.length;
  }
  // ছবি পাঠানোর আগেই ছোট করে, যাতে দুর্বল নেটেও যায়
  const pics = $('[data-pics]');
  const small = async (f) => {
    try {
      const b = await createImageBitmap(f);
      const k = Math.min(1, 1600 / Math.max(b.width, b.height));
      if (k === 1 && f.size < 9e5) return f;
      const c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) });
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      const out = await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.82); });
      return out ? new File([out], `${f.name.replace(/\.\w+$/, '')}.jpg`, { type: 'image/jpeg' }) : f;
    } catch { return f; }
  };
  const max = Number(pics?.dataset.pics);
  const snaps = [];
  const showSnaps = () => {
    const box = new DataTransfer();
    for (const f of snaps) box.items.add(f);
    pics.files = box.files;
    $('[data-shots]').replaceChildren(...snaps.map((f, i) => {
      const b = el('button', { type: 'button', 'aria-label': t('ছবিটা বাদ দিন', 'Remove this photo') }, el('img', { src: URL.createObjectURL(f), alt: '' }), icon('M18 6 6 18M6 6l12 12'));
      b.addEventListener('click', () => { snaps.splice(i, 1); showSnaps(); pics.focus(); });
      return b;
    }));
    $('.snaps .snap-add').hidden = snaps.length >= max;
  };
  pics?.addEventListener('change', async () => {
    const go = $('[name="nr_tell"]', pics.form);
    go.disabled = true;
    // ক্যামেরায় একবারে একটাই তোলা যায়, তাই নতুনগুলো আগেরগুলোর সাথে যোগ হয়
    for (const f of [...pics.files].slice(0, max - snaps.length)) snaps.push(await small(f)); // eslint-disable-line no-await-in-loop
    showSnaps();
    go.disabled = false;
  });
  // দুইবার চাপলেও একবারই যায়
  $('[data-tell]')?.addEventListener('submit', (e) => {
    if (e.target.gone) { e.preventDefault(); return; }
    e.target.gone = true;
    $('[name="nr_tell"]', e.target).setAttribute('aria-disabled', 'true');
  });
  addEventListener('pageshow', (e) => { const f = $('[data-tell]'); if (e.persisted && f) { f.gone = false; $('[name="nr_tell"]', f).removeAttribute('aria-disabled'); } });

  const done = async (b) => {
    if (!b?.classList.contains('add')) return;
    await b.flight;
    b.nest?.classList.remove('hop');
    show(b, b.dataset.product_id);
    b.classList.add('done');
    clearTimeout(b.t);
    b.t = setTimeout(() => b.classList.remove('done'), 1800);
    const what = (b.getAttribute('aria-label') || '').replace(/ (?:ব্যাগে রাখুন|প্রি-অর্ডার করুন)$/, '').replace(/^Add (.*) to cart$/, '$1').replace(/^Pre-order /, '');
    say(t(`${what} ব্যাগে রাখা হয়েছে`, `${what} added to cart`));
  };
  /** WooCommerce-এর নিজের দরজা দিয়েই রাখে, তাই স্টক, Pixel আর অন্য প্লাগইনের নিয়ম আগের মতোই চলে। */
  const put = async (data, b) => {
    const $b = jq() ? jq()(b) : null;
    b.classList.add('loading');
    launch(b);
    if ($b) jq()(document.body).trigger('adding_to_cart', [$b, Object.fromEntries(data)]);
    try {
      const d = await (await fetch(url('add_to_cart'), { method: 'POST', body: data })).json();
      if (d.error) { location.href = d.product_url || location.href; return false; }
      if (NR.go) { location.href = NR.go; return false; }
      await b.flight;
      // WooCommerce-এর নিজের script পেজে থাকলে টুকরো সে-ই বসায়। দুবার বসালে Pixel-এর AddToCart-ও দুবার যেত।
      const was = $('.nr-count');
      if ($b) jq()(document.body).trigger('added_to_cart', [d.fragments, d.cart_hash, $b]);
      if (!$b || was?.isConnected) fill(d);
      return true;
    } catch {
      return null;
    } finally {
      b.classList.remove('loading');
      b.nest?.classList.remove('hop');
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
  // Elementor-এর editor-এ ব্লক বদলালে নতুন করে আঁকা হয়, তখন স্লাইডার আর সারিও নতুন করে চালু
  const redraw = () => window.elementorFrontend?.hooks?.addAction('frontend/element_ready/widget', (x) => {
    const at = x[0] || x;
    $$('[data-slider]', at).forEach(slider);
    $$('[data-row]', at).forEach((row) => slideRow(row));
  });
  if (editing && jq()) {
    if (window.elementorFrontend?.hooks) redraw();
    else jq()(window).on('elementor/frontend/init', redraw);
  }

  // ── খোঁজা ──────────────────────────────────
  // @use find
  const search = $('#search');
  let index = null; let asking = false;
  const load = async () => {
    if (index || asking) return;
    asking = true;
    // তৈরি ফাইলটা আগে, সেটা না থাকলে WordPress-এর কাছ থেকে
    for (const from of [NR.index, NR.rest]) {
      try { if (from && !index) index = (await (await fetch(from)).json()).map((p) => ({ p, gone: p.g, terms: terms(p.b, p.f, p.s) })); } catch { index = null; }
    }
    asking = false;
    if (search.open) paintHits();
  };
  const paintHits = () => {
    const q = $('#q').value.trim();
    paintPast();
    $('#finding').hidden = !q || !!index;
    const hits = q && index ? find(q, index) : [];
    $('#hits').replaceChildren(...hits.map(({ p }) => el('li', {}, el('a', { href: p.u },
      el('span', { className: p.cut ? 'pic' : 'pic photo' }, el('img', { src: p.i, alt: '', loading: 'lazy' })),
      el('span', {}, el('b', { textContent: p.n }), el('i', { textContent: p.g ? t('এখন স্টকে নেই', 'Out of stock now') : p.c })),
      el('span', { className: 'hp', textContent: p.p })))));
    $('#nohit').hidden = !q || !index || hits.length > 0;
    $('#hit-count').textContent = q && index ? t(`${bn(hits.length)}টি পণ্য পাওয়া গেছে`, `${hits.length} product${hits.length === 1 ? '' : 's'} found`) : '';
  };
  $$('[data-open]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    const d = $(`#${b.dataset.open}`);
    d.showModal();
    if (d === search) { $('#q').value = ''; load(); paintHits(); $('#q').focus(); }
  }));
  $('[data-open="search"]')?.addEventListener('pointerdown', load);
  $$('dialog.search, dialog.menu, dialog.sidebag').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d === side ? bag.shut() : d.close(); }));
  // নেট কেটে গিয়ে তালিকা না এসে থাকলে লিখতে লিখতে আবার চায়
  $('#q')?.addEventListener('input', () => { load(); paintHits(); });
  $('#hits')?.addEventListener('click', (e) => { if (e.target.closest('a')) searched($('#q').value); });
  search?.addEventListener('close', () => { if ($('#hits a')) searched($('#q').value); });
  $('#search-form')?.addEventListener('submit', (e) => {
    const q = $('#q').value.trim();
    searched(q);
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
      extra = Number(d.price) * q || 0;
      paintRoads();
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
    const added = (id) => {
      extra = 0;
      paintRoads();
      show($('.single_add_to_cart_button', buy), id);
      const href = NR.order || NR.cart;
      $('.said', buy).replaceChildren(t('ব্যাগে রাখা হয়েছে। ', 'Added to cart. '), el('a', { href, textContent: t('ব্যাগ দেখুন', 'View cart') }));
      $('[data-bb]')?.replaceChildren(el('a', { className: 'bb-link', href, textContent: t('রাখা হয়েছে, ব্যাগ দেখুন', 'Added, view cart') }));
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
      if (ok) added(id);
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
    body.on('adding_to_cart', (e, $b) => { if (wooHas() && $b?.[0]?.matches('.ajax_add_to_cart')) launch($b[0]); });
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

    // বাংলা সংখ্যায় মোবাইল নম্বর লিখলে WooCommerce ঘরটা লাল করে, তাই লেখার সাথেই বদলে নেওয়া
    document.addEventListener('input', (e) => {
      if (e.target.id === 'billing_phone' && /[০-৯]/.test(e.target.value)) e.target.value = e.target.value.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
    }, true);
    // হিসাব নতুন হলে WooCommerce খালি bKash ঘর দুটোকেও ভুল বলে লাল করে, ক্রেতা কিছু লেখার আগেই
    body.on('updated_checkout', () => $$('.bk .woocommerce-invalid').forEach((x) => {
      const i = $('input', x);
      if (!i || i.value) return;
      x.classList.toggle('woocommerce-invalid', false);
      x.classList.toggle('woocommerce-invalid-required-field', false);
      i.setAttribute('aria-invalid', 'false');
    }));
    // খালি ব্যাগে "ফিরিয়ে আনুন" চাপলে সোজা অর্ডারের পেজে ফেরে
    if (NR.order) document.addEventListener('click', (e) => { if (e.target.closest('.restore-item')) e.stopPropagation(); }, true);

    // ── ব্যাগের পেজ থেকেই অর্ডার (inc/onepage.php): পরিমাণ, সরানো, ফিরিয়ে আনা, কুপন ──
    // বদলগুলো লুকানো ঘরে জমা হয়ে WooCommerce-এর নিজের update_checkout-এর সাথেই যায়, আলাদা অনুরোধ লাগে না
    const box = $('.nr-order');
    if (box) {
      const sent = $('.nr-sent', box);
      let later = 0; let last = null;
      const held = (name) => $$('input', sent).find((i) => i.name === name);
      const keep = (name, value) => { const i = held(name); if (i) i.value = value; else sent.append(el('input', { type: 'hidden', name, value })); };
      const send = (ms) => { clearTimeout(later); later = setTimeout(() => { later = 0; body.trigger('update_checkout'); }, ms); };
      const lines = () => $$('.nr-line', box);
      const ready = () => {
        lines().forEach((li) => {
          const i = $('.quantity input', li);
          if (!i || $('.step', li)) return;
          i.removeAttribute('name');
          const more = held(`nr_qty[${li.dataset.key}]`);
          if (more && Number(more.value) > 0) i.value = more.value;
          else if (more) li.hidden = true;
        });
        steppers();
      };
      ready();
      box.addEventListener('change', (e) => {
        const li = e.target.closest('.nr-line');
        if (li && e.target.matches('.quantity input')) { keep(`nr_qty[${li.dataset.key}]`, e.target.value); send(450); }
      });
      // ফোনে নিচের বার: মোট আর "অর্ডার করুন" সবসময় হাতের কাছে। আসল বোতামটাই চাপে, তাই পেমেন্ট আর Pixel আগের মতোই চলে
      const bar = $('.orderbar');
      if (bar) {
        const go = $('[data-order]', bar);
        const near = new IntersectionObserver((seen) => bar.classList.toggle('away', seen[seen.length - 1].isIntersecting));
        const watch = () => {
          const b = $('#place_order');
          near.disconnect();
          if (b) { near.observe(b); go.textContent = b.textContent.trim() || b.value; }
        };
        watch();
        body.on('updated_checkout payment_method_selected', watch);
        go.addEventListener('click', () => {
          const empty = $$('#customer_details .validate-required :is(input, textarea, select)').find((i) => i.offsetParent && !i.value.trim());
          if (!empty) { $('#place_order')?.click(); return; }
          // ভুলের তালিকা দেখানোর বদলে সোজা খালি ঘরটায় নিয়ে যাওয়া
          const row = empty.closest('.form-row');
          const name = $('label', row)?.firstChild.textContent.trim() || '';
          row.classList.add('woocommerce-invalid');
          row.scrollIntoView({ block: 'center' });
          empty.focus({ preventScroll: true });
          say(t(`${name} লিখুন`, `Please fill in: ${name}`));
        });
      }
      const coupon = async () => {
        const i = $('.nr-coupon input', box); const b = $('[data-coupon]', box); const said = $('.nr-coupon-said', box);
        const code = i.value.trim();
        if (!code) { i.focus(); return; }
        b.disabled = true;
        try {
          said.innerHTML = await (await fetch(url('apply_coupon'), { method: 'POST', body: new URLSearchParams({ security: window.wc_checkout_params.apply_coupon_nonce, coupon_code: code }) })).text();
          if (!$('.woocommerce-error, .is-error', said)) i.value = '';
          body.trigger('update_checkout', { update_shipping_method: false });
        } catch { said.textContent = t('কুপন দেওয়া গেল না, আবার চেষ্টা করুন।', 'Could not apply the coupon. Please try again.'); }
        b.disabled = false;
      };
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('.nr-coupon input')) { e.preventDefault(); coupon(); } });
      box.addEventListener('click', (e) => {
        const li = e.target.closest('.nr-line');
        const step = e.target.closest('.step button');
        if (step) last = [li.dataset.key, step === step.parentElement.lastElementChild ? 1 : 0];
        // শেষ জিনিসটা সরালে WooCommerce-এর নিজের লিংকেই যায়: খালি ব্যাগের পেজে "ফিরিয়ে আনুন" থাকে
        if (li && e.target.closest('.remove') && lines().filter((x) => !x.hidden).length > 1) { e.preventDefault(); li.hidden = true; keep(`nr_qty[${li.dataset.key}]`, 0); send(0); say(t('বাদ দেওয়া হয়েছে', 'Removed')); }
        const back = e.target.closest('[data-back]');
        if (back) { held(`nr_qty[${back.dataset.back}]`)?.remove(); keep('nr_back', back.dataset.back); back.disabled = true; send(0); }
        if (e.target.closest('[data-coupon]')) coupon();
        const open = e.target.closest('[data-coupon-open]');
        if (open) { open.setAttribute('aria-expanded', 'true'); $('.nr-coupon input', box).focus(); }
      });
      body.on('updated_checkout', () => {
        if (!later) sent.replaceChildren();
        ready();
        counted();
        if (last && document.activeElement === document.body) lines().find((l) => l.dataset.key === last[0])?.querySelectorAll('.step button')[last[1]]?.focus({ preventScroll: true });
        last = null;
      });
    }
  }

  // ── পয়েন্ট: কতটা ব্যবহার করবেন সেটা লিখলে বোতামে টাকাটা বদলায়, চাপলে WooCommerce-এর হিসাবের সাথেই যায় ──
  const points = (i) => {
    const typed = Number(i.value.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, '')) || 0;
    const { x, tk, min, max } = Object.fromEntries(Object.entries(i.dataset).map(([k, v]) => [k, Number(v)]));
    const n = Math.max(min, Math.min(max, Math.floor(typed / x) * x));
    return [n, (n / x) * tk];
  };
  document.addEventListener('input', (e) => { if (e.target.matches('.nr-pts-use input')) $('span', e.target.parentElement).textContent = taka(points(e.target)[1]); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.nr-pts-use input')) { e.preventDefault(); e.target.nextElementSibling.click(); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-points]');
    if (!b || !window.jQuery) return;
    const box = b.closest('.nr-pts');
    $('[name="nr_points"]', box).value = b.dataset.points || points($('.nr-pts-use input', box))[0];
    b.disabled = true;
    window.jQuery(document.body).trigger('update_checkout', { update_shipping_method: false });
  });
}
