// Filters apply as they change and results load in place; without this file the form still works.
const { L, toast } = window.JB, $ = (s, r = document) => r.querySelector(s), wide = matchMedia('(min-width: 900px)');
let running;
async function load(url, { push = true, append = false } = {}) {
  running?.abort(); running = new AbortController();
  const box = $('#results'); box.setAttribute('aria-busy', 'true');
  try {
    const text = await fetch(url, { signal: running.signal }).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); });
    const next = new DOMParser().parseFromString(text, 'text/html');
    if (append) { $('#grid').append(...next.querySelectorAll('#grid > .card')); const m = $('[data-more]', next); m ? $('[data-more]').replaceWith(m) : $('[data-more]').remove(); } else {
      box.replaceWith($('#results', next)); const open = $('#filters').classList.contains('open'), y = $('#filters').scrollTop, id = document.activeElement?.id;
      const side = $('#filters', next); if (open) side.classList.add('open'); $('#filters').replaceWith(side); side.scrollTop = y; if (id) document.getElementById(id)?.focus({ preventScroll: true });
      document.title = next.title; if (push) { history.pushState(null, '', url); if (!open && box.getBoundingClientRect().top < 0) scrollTo({ top: 0 }); }
    }
  } catch (e) { if (e.name !== 'AbortError') toast(L('লোড হয়নি, আবার চেষ্টা করুন', 'Could not load, try again')); } finally { $('#results')?.removeAttribute('aria-busy'); }
}
const urlOf = (f) => { const p = new URLSearchParams(); for (const [k, v] of new FormData(f)) if (v !== '') p.set(k, v); return `/search?${p}`; };
const setOpen = (on) => { $('#filters').classList.toggle('open', on); document.body.classList.toggle('locked', on); if (on) $('#filters select')?.focus({ preventScroll: true }); };
document.addEventListener('change', (e) => {
  const f = e.target.closest('[data-filters]');
  if (f) { if (e.target.name === 'cat') for (const x of [...f.elements]) if (x.name && !['cat', 'q', 'upazila', 'min', 'max', 'sort', 'photo'].includes(x.name)) x.disabled = true; load(urlOf(f)); } else if (e.target.matches('[data-sort]')) load(e.target.value);
});
document.addEventListener('submit', (e) => { if (e.target.matches('[data-filters]')) { e.preventDefault(); load(urlOf(e.target)); if (!wide.matches) { setOpen(false); scrollTo({ top: 0 }); } } });
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-filters-open]')) setOpen(true); else if (e.target.closest('[data-filters-close]')) setOpen(false);
  const more = e.target.closest('[data-more]'); if (more) { e.preventDefault(); load(more.href, { append: true }); }
  const chip = e.target.closest('#results .chips a'); if (chip && !e.ctrlKey && !e.metaKey) { e.preventDefault(); load(chip.href); }
});
addEventListener('popstate', () => load(location.href, { push: false }));
