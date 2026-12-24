const { L, post, toast } = window.JB;
document.querySelector('[data-avatar]')?.addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const old = document.querySelector('.avarow .ava'), im = new Image(); im.className = 'ava ava-lg'; im.alt = ''; im.src = URL.createObjectURL(f); old.replaceWith(im); });

/* Push notifications, offered only where the phone supports them */
const box = document.querySelector('[data-push]'), btn = document.querySelector('[data-push-btn]');
if (box && 'serviceWorker' in navigator && 'PushManager' in window && Notification.permission !== 'denied') {
  box.hidden = false; const label = btn.querySelector('span'), done = () => { label.textContent = L('নোটিফিকেশন চালু আছে', 'Notifications are on'); btn.disabled = true; };
  const reg = await navigator.serviceWorker.ready; if (await reg.pushManager.getSubscription()) done();
  btn.addEventListener('click', async () => {
    if ((await Notification.requestPermission()) !== 'granted') { toast(L('ব্রাউজারের সেটিংস থেকে নোটিফিকেশনের অনুমতি দিন', 'Allow notifications in your browser settings')); return; }
    try { const { key } = await fetch('/api/push/key').then((r) => r.json()); const raw = atob(key.replace(/-/g, '+').replace(/_/g, '/')); const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)) }); if (await post('/api/push', s.toJSON())) done(); } catch { toast(L('চালু করা গেল না, আবার চেষ্টা করুন', 'Could not turn them on, try again')); }
  });
}
