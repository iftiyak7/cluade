const { onMessage, post, toast, L } = window.JB, $ = (s, r = document) => r.querySelector(s), main = $('[data-conv]');
if (!main) onMessage(() => location.reload()); else {
  const list = $('[data-msgs]'), id = main.dataset.conv, form = $('[data-send]'), box = form?.elements.body;
  const bottom = () => { list.scrollTop = list.scrollHeight; }; bottom(); addEventListener('load', bottom);
  let busy = false, again = false;
  /** Adds every message newer than the last one shown. */
  async function pull() {
    if (busy) { again = true; return; } busy = true;
    try { const last = [...list.querySelectorAll('[data-mid]')].at(-1)?.dataset.mid ?? 0; const r = await fetch(`/chat/${id}/since/${last}?read=${document.hidden ? 0 : 1}`); if (r.ok) { const t = await r.text(); if (t) { const near = list.scrollHeight - list.scrollTop - list.clientHeight < 160; list.insertAdjacentHTML('beforeend', t); if (near || list.lastElementChild.classList.contains('out')) bottom(); } } } catch { /* the next event retries */ } finally { busy = false; if (again) { again = false; pull(); } }
  }
  onMessage((d) => { if (d.catchUp || String(d.conv) === id) pull(); });
  const grow = () => { box.style.height = 'auto'; box.style.height = `${box.scrollHeight + 2}px`; };
  async function send(text) { const r = await post(form.action, { body: text }); if (r) { $('.quick')?.remove(); await pull(); return true; } return false; }
  form?.addEventListener('submit', async (e) => { e.preventDefault(); const t = box.value.trim(); if (!t) return; box.value = ''; grow(); if (!(await send(t))) { box.value = t; grow(); } box.focus(); });
  box?.addEventListener('input', grow);
  box?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); } });
  document.querySelectorAll('[data-quick]').forEach((b) => b.addEventListener('click', () => send(b.textContent)));
  addEventListener('offline', () => toast(L('ইন্টারনেট সংযোগ নেই', 'You are offline')));
}
