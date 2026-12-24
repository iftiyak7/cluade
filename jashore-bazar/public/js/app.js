// Shared by every page. Later modules use window.JB.
const doc = document, root = doc.documentElement, bn = root.lang === 'bn';
const L = (b, e) => (bn ? b : e);
const digits = (s) => (bn ? String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]) : String(s));
const sprite = doc.querySelector('svg.i use')?.getAttribute('href')?.split('#')[0] ?? '/icons.svg';
const icon = (n) => `<svg class="i" aria-hidden="true"><use href="${sprite}#${n}"/></svg>`;
const signedIn = !!doc.body.dataset.user;

function toast(text) {
  const t = Object.assign(doc.createElement('p'), { className: 'toast', textContent: text });
  doc.querySelector('.toasts').append(t); setTimeout(() => t.remove(), 4500);
}
/** POST that expects JSON. Sends signed-out visitors to sign in; shows the server's own error text. */
async function post(url, body) {
  let r; try { r = await fetch(url, { method: 'POST', headers: { accept: 'application/json', ...(body instanceof FormData || !body ? {} : { 'content-type': 'application/json' }) }, body: body instanceof FormData || !body ? body : JSON.stringify(body) }); } catch { toast(L('ইন্টারনেট সংযোগ দেখুন', 'Check your internet connection')); return null; }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && data.login) { location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`; return null; }
  if (!r.ok) { toast(data.error ?? L('হলো না, আবার চেষ্টা করুন', 'That did not work, try again')); return null; }
  return data;
}

/* Clicks handled in one place, so cards added later work too. */
doc.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-fav],[data-open],[data-close],[data-theme-toggle],[data-share],[data-reveal],[data-reload],[data-install]');
  if (!t) { if (e.target.matches?.('dialog')) e.target.close(); return; }
  if (t.dataset.fav) {
    e.preventDefault(); const same = doc.querySelectorAll(`[data-fav="${t.dataset.fav}"]`), on = t.getAttribute('aria-pressed') !== 'true', set = (v) => same.forEach((b) => b.setAttribute('aria-pressed', v));
    set(on); const r = await post(`/api/ad/${t.dataset.fav}/fav`); set(r ? r.on : !on);
  } else if (t.dataset.open) doc.getElementById(t.dataset.open)?.showModal();
  else if ('close' in t.dataset) t.closest('dialog')?.close();
  else if ('themeToggle' in t.dataset) {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches, next = dark ? 'light' : 'dark';
    root.dataset.theme = next; doc.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
  } else if (t.dataset.share && navigator.share) { e.preventDefault(); navigator.share({ title: t.dataset.share, url: location.href.split('?')[0] }).catch(() => {}); }
  else if (t.dataset.reveal) { const i = doc.getElementById(t.dataset.reveal); i.type = i.type === 'password' ? 'text' : 'password'; }
  else if ('reload' in t.dataset) location.reload();
  else if ('install' in t.dataset && installer) { installer.prompt(); await installer.userChoice; installer = null; t.hidden = true; }
});
let installer; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; const b = doc.querySelector('[data-install]'); if (b) b.hidden = false; });

doc.addEventListener('submit', async (e) => {
  const f = e.target;
  if (f.dataset.confirm && !confirm(f.dataset.confirm)) { e.preventDefault(); return; }
  if (f.dataset.ajax) { e.preventDefault(); const r = await post(f.action, Object.fromEntries(new FormData(f))); if (r) { f.closest('dialog')?.close(); toast(r.message); } }
});

/* Search suggestions */
for (const f of doc.querySelectorAll('[data-suggest]')) {
  const input = f.querySelector('input[name=q]'), box = f.querySelector('.suggest'); let timer, last = '', at = -1;
  input.setAttribute('aria-autocomplete', 'list');
  const close = () => { box.hidden = true; at = -1; };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(async () => {
    const q = input.value.trim(); if (q === last) return; last = q; if (!q) return close();
    const rows = await fetch(`/api/suggest?q=${encodeURIComponent(q)}`).then((r) => (r.ok ? r.json() : [])).catch(() => []); if (input.value.trim() !== q) return;
    box.replaceChildren(...rows.map((r) => { const a = doc.createElement('a'); a.href = r.url; a.role = 'option'; a.tabIndex = -1; const s = doc.createElement('span'), m = doc.createElement('small'); s.textContent = r.text; m.textContent = r.in; a.append(s, m); return a; }));
    at = -1; box.hidden = !rows.length;
  }, 160); });
  input.addEventListener('keydown', (e) => {
    const all = [...box.children]; if (e.key === 'Escape') return close(); if (box.hidden || !all.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length; all.forEach((a, i) => a.setAttribute('aria-selected', i === at)); } else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); all[at].click(); }
  });
  f.addEventListener('focusout', (e) => { if (!f.contains(e.relatedTarget)) setTimeout(close, 150); });
}

/* Live unread counts and new messages, while the page is in view */
const listeners = new Set();
if (signedIn && 'EventSource' in window) {
  let es;
  const setBadge = (k, n) => doc.querySelectorAll(`[data-badge="${k}"]`).forEach((b) => { b.textContent = digits(Math.min(n, 99)); b.hidden = !n; });
  const start = () => { if (es) return; es = new EventSource('/api/live');
    es.addEventListener('unread', (e) => { const d = JSON.parse(e.data); setBadge('chat', d.chat); setBadge('notes', d.notes); navigator.setAppBadge?.(d.chat + d.notes).catch(() => {}); });
    es.addEventListener('message', (e) => { if (e.data) for (const fn of listeners) fn(JSON.parse(e.data)); }); };
  const stop = () => { es?.close(); es = null; };
  doc.addEventListener('visibilitychange', () => (doc.hidden ? stop() : (start(), listeners.forEach((fn) => fn({ catchUp: true })))));
  addEventListener('pagehide', stop); addEventListener('pageshow', () => !doc.hidden && start());
  if (!doc.hidden) start();
}

if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});
window.JB = { L, digits, icon, toast, post, onMessage: (fn) => listeners.add(fn), signedIn };
