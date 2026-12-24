// Live updates to open pages (server-sent events) and push notifications to phones.
import * as webpush from 'web-push';
import { nowSec } from './util.js';

export function notifier(db, settings, config, log) {
  const open = new Map(); // user id -> set of response streams
  let vapid = settings.get('vapid');
  if (!vapid) { vapid = JSON.stringify(webpush.generateVAPIDKeys()); settings.set('vapid', vapid); }
  const keys = JSON.parse(vapid);
  const subject = config.siteUrl.startsWith('https://') ? config.siteUrl : 'https://example.com';

  const live = (userId, event, data) => { for (const res of open.get(userId) ?? []) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
  async function push(userId, payload) {
    for (const s of db.all('SELECT * FROM push_subs WHERE user_id = ?', userId)) {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 86400, urgency: 'high', timeout: 10_000, vapidDetails: { subject, publicKey: keys.publicKey, privateKey: keys.privateKey } }); } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) db.run('DELETE FROM push_subs WHERE endpoint = ?', s.endpoint); else log?.warn({ code: e.statusCode, err: e.message }, 'push failed');
      }
    }
  }
  const beat = setInterval(() => { for (const set of open.values()) for (const r of set) r.write(': keep\n\n'); }, 25_000); beat.unref();

  return {
    publicKey: keys.publicKey, live,
    push: (userId, payload) => { push(userId, payload).catch(() => {}); },
    unread: (userId) => ({
      chat: db.one('SELECT COALESCE(SUM(CASE WHEN buyer_id = ?1 THEN buyer_unread ELSE seller_unread END), 0) AS n FROM conversations WHERE buyer_id = ?1 OR seller_id = ?1', userId).n,
      notes: db.one('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0', userId).n,
    }),
    /** Saves a notification, updates open pages and pings the phone. Text is chosen when shown, in the reader's language. */
    add(userId, kind, data, url) {
      db.run('INSERT INTO notifications(user_id, kind, data, url, created_at) VALUES(?, ?, ?, ?, ?)', userId, kind, JSON.stringify(data), url, nowSec());
      db.run('DELETE FROM notifications WHERE user_id = ?1 AND id NOT IN (SELECT id FROM notifications WHERE user_id = ?1 ORDER BY id DESC LIMIT 100)', userId);
      live(userId, 'unread', this.unread(userId));
      const u = db.one('SELECT lang FROM users WHERE id = ?', userId);
      if (u) this.push(userId, { ...noteText(kind, data, u.lang), url });
    },
    subscribe(userId, res) { if (!open.has(userId)) open.set(userId, new Set()); const set = open.get(userId); if (set.size >= 10) { const oldest = set.values().next().value; set.delete(oldest); oldest.end(); } set.add(res); return () => { set.delete(res); if (!set.size) open.delete(userId); }; },
    isOnline: (userId) => open.has(userId),
    close() { clearInterval(beat); for (const set of open.values()) for (const r of set) r.end(); open.clear(); },
  };
}

export function noteText(kind, d, lang) {
  const L = (bn, en) => (lang === 'bn' ? bn : en);
  switch (kind) {
    case 'approved': return { title: L('বিজ্ঞাপন চালু হয়েছে', 'Your ad is live'), body: d.title };
    case 'rejected': return { title: L('বিজ্ঞাপন প্রকাশ করা যায়নি', 'Your ad was not published'), body: `${d.title}${d.reason ? `: ${d.reason}` : ''}` };
    case 'removed': return { title: L('বিজ্ঞাপন সরিয়ে নেওয়া হয়েছে', 'Your ad was taken down'), body: `${d.title}${d.reason ? `: ${d.reason}` : ''}` };
    case 'match': return { title: L(`নতুন বিজ্ঞাপন: ${d.label}`, `New ad: ${d.label}`), body: d.title };
    case 'price': return { title: L('পছন্দের জিনিসের দাম কমেছে', 'Price dropped on a saved ad'), body: d.title };
    case 'expiring': return { title: L('বিজ্ঞাপনের মেয়াদ শেষ হচ্ছে', 'Your ad is about to expire'), body: d.title };
    case 'featured': return { title: L('বিজ্ঞাপন ফিচার করা হয়েছে', 'Your ad is now featured'), body: d.title };
    default: return { title: d.title ?? '', body: d.body ?? '' };
  }
}
