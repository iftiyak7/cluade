const { L, digits, post } = window.JB, $ = (s, r = document) => r.querySelector(s);

/* Photos: swipe, arrows, thumbnails, full screen */
const gal = $('[data-gallery]');
if (gal) {
  const track = $('.gal-track', gal), slides = [...track.children], thumbs = [...document.querySelectorAll('[data-thumb]')]; let at = 0;
  const go = (i) => track.scrollTo({ left: slides[(i + slides.length) % slides.length].offsetLeft, behavior: 'smooth' });
  track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i === at) return; at = i; const n = $('[data-at]', gal); if (n) n.textContent = digits(i + 1); thumbs.forEach((t, k) => (k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'))); thumbs[i]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, { passive: true });
  gal.addEventListener('click', (e) => { const s = e.target.closest('[data-step]'), z = e.target.closest('[data-zoom]'); if (s) go(at + Number(s.dataset.step)); if (z) { const d = $('#zoom'); d.querySelectorAll('img[data-src]').forEach((im) => { im.src = im.dataset.src; delete im.dataset.src; }); d.showModal(); const zt = $('.zoom-track', d); zt.scrollLeft = zt.clientWidth * Number(z.dataset.zoom); } });
  thumbs.forEach((t, i) => t.addEventListener('click', () => go(i)));
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(at + (e.key === 'ArrowRight' ? 1 : -1)); } });
}

/* The number is fetched only when someone asks for it */
const acts = $('.acts'), call = $('[data-call]'); let got;
const number = async () => (got ??= await post(`/api/ad/${acts.dataset.ad}/phone`));
call?.addEventListener('click', async () => { const had = got; const r = await number(); if (!r) return; $('[data-call-text]').textContent = r.show; acts.classList.add('shown'); if (had || matchMedia('(pointer: coarse)').matches) location.href = `tel:${r.phone}`; });
$('[data-wa]')?.addEventListener('click', async () => { const r = await number(); if (r?.wa) location.href = r.wa; });

/* Show the offer in words of money as it is typed */
const offer = $('#offer'); offer?.addEventListener('input', () => offer.setCustomValidity(/^[\d০-৯,\s]*$/.test(offer.value) ? '' : L('শুধু সংখ্যা লিখুন', 'Numbers only')));
