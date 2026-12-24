// Creating, editing and moving ads through their states.
import { getSub, KINDS, PRICE_TYPES, unitsFor } from './data/catalog.js';
import { getUpazila } from './data/places.js';
import { cleanText, oneLine, parseNumber, normalizePhone, nowSec, DAY } from './util.js';
import { indexListing, matches, parseFilter, norm } from './search.js';
import { MAX_PHOTOS } from './photos.js';

/** Checks a posted form. Returns { values, errors }; errors are [bangla, english] by field. */
export function readForm(b, sub) {
  const errors = {}, v = { sub: sub.id, cat: sub.cat.id, attrs: {} };
  v.kind = sub.kinds.includes(b.kind) ? b.kind : sub.kinds[0];
  v.title = oneLine(b.title, 90);
  if ([...v.title].length < 5) errors.title = ['শিরোনামে অন্তত ৫টি অক্ষর লিখুন', 'Write at least 5 characters'];
  v.descr = cleanText(b.descr, 4000);
  v.price_type = Object.hasOwn(PRICE_TYPES, b.price_type) ? b.price_type : 'fixed';
  const price = parseNumber(b.price);
  if (['ask', 'free'].includes(v.price_type)) v.price = v.price_type === 'free' ? 0 : null;
  else if (Number.isNaN(price) || (price !== null && (price < 1 || price > 1e11))) errors.price = ['দাম শুধু সংখ্যায় লিখুন', 'Write the price in numbers'];
  else if (price === null) { if (v.kind === 'want' || v.kind === 'seek') { v.price = null; v.price_type = 'ask'; } else errors.price = ['দাম লিখুন, অথবা "আলোচনা সাপেক্ষে" বেছে নিন', 'Write a price, or choose "Price on request"']; } else v.price = Math.round(price);
  const units = unitsFor(sub, v.kind); v.unit = units.includes(b.unit) ? b.unit : units[0];
  v.cond = sub.condition && v.kind !== 'want' ? (b.cond === 'new' ? 'new' : 'used') : null;
  if (getUpazila(b.upazila)) v.upazila = b.upazila; else errors.upazila = ['উপজেলা বেছে নিন', 'Choose an upazila'];
  v.area = oneLine(b.area, 60);
  v.phone = normalizePhone(b.phone); if (!v.phone) errors.phone = ['১১ সংখ্যার মোবাইল নম্বর দিন, যেমন 01712345678', 'Enter an 11-digit mobile number, like 01712345678'];
  v.whatsapp = b.whatsapp === '1' ? 1 : 0;
  for (const f of sub.fields) {
    const s = b[`a_${f.id}`]; if (s === undefined || s === '') continue;
    if (f.type === 'select') { if (f.options.some((o) => o.v === s)) v.attrs[f.id] = s; } else if (f.type === 'number') {
      const n = parseNumber(s);
      if (Number.isNaN(n) || n < f.min || n > f.max) errors[`a_${f.id}`] = ['সঠিক সংখ্যা দিন', 'Enter a valid number']; else if (n !== null) v.attrs[f.id] = n;
    } else { const t = oneLine(s, f.maxlength); if (t) v.attrs[f.id] = t; }
  }
  v.photos = [b.photos ?? []].flat().flatMap((s) => String(s).split(',')).filter((s) => /^[a-z0-9]{8,40}$/.test(s)).slice(0, MAX_PHOTOS);
  return { values: v, errors };
}

export function listingService({ db, settings, photos, notify }) {
  const get = (id) => db.one('SELECT * FROM listings WHERE id = ?', id);
  const flagged = (v) => { const t = ` ${norm(`${v.title} ${v.descr}`)} `; return settings.get('flag_words').split(/[,\n]/).map(norm).some((w) => w && t.includes(` ${w}`)); };
  function firstStatus(user, v) {
    if (['admin', 'mod'].includes(user.role)) return 'active';
    if (flagged(v)) return 'pending';
    const mode = settings.get('moderation');
    if (mode === 'all') return 'pending';
    if (mode === 'first' && !db.one("SELECT 1 AS ok FROM listings WHERE user_id = ? AND status IN ('active','sold','paused')", user.id)) return 'pending';
    return 'active';
  }
  /** Tells people whose saved search fits a newly published ad. */
  function announce(l) {
    let sent = 0;
    for (const s of db.all('SELECT * FROM searches WHERE user_id <> ? ORDER BY id LIMIT 5000', l.user_id)) {
      if (matches(db, parseFilter(Object.fromEntries(new URLSearchParams(s.query))), l.id)) { notify.add(s.user_id, 'match', { title: l.title, label: s.label }, `/ad/${l.id}`); if (++sent >= 500) break; }
    }
  }
  const expiry = () => nowSec() + Number(settings.get('expire_days')) * DAY;
  return {
    get,
    liveCount: (userId) => db.one("SELECT COUNT(*) AS n FROM listings WHERE user_id = ? AND status IN ('active','pending')", userId).n,
    create(user, v) {
      const now = nowSec(), status = firstStatus(user, v);
      const l = db.tx(() => {
        const { lastInsertRowid } = db.run(`INSERT INTO listings(user_id, cat, sub, kind, title, descr, price, price_type, unit, cond, upazila, area, attrs, phone, whatsapp, status, created_at, updated_at, bumped_at, expires_at)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, user.id, v.cat, v.sub, v.kind, v.title, v.descr, v.price, v.price_type, v.unit, v.cond, v.upazila, v.area, JSON.stringify(v.attrs), v.phone, v.whatsapp, status, now, now, now, expiry());
        const row = get(Number(lastInsertRowid)); photos.attach(row.id, user.id, v.photos); indexListing(db, row); return row;
      });
      if (status === 'active') announce(l);
      return l;
    },
    update(user, l, v) {
      const now = nowSec(), dropped = l.price && v.price && v.price < l.price && l.unit === v.unit;
      // An edit cannot be used to slip past review; an ad on hold or turned down goes back to the queue.
      const staff = ['admin', 'mod'].includes(user.role);
      const status = staff ? l.status : l.status === 'rejected' || l.status === 'pending' || flagged(v) || settings.get('moderation') === 'all' ? 'pending' : l.status;
      const row = db.tx(() => {
        db.run(`UPDATE listings SET cat=?, sub=?, kind=?, title=?, descr=?, old_price=?, price=?, price_type=?, unit=?, cond=?, upazila=?, area=?, attrs=?, phone=?, whatsapp=?, status=?, reason=NULL, updated_at=? WHERE id=?`,
          v.cat, v.sub, v.kind, v.title, v.descr, dropped ? l.price : v.price === l.price ? l.old_price : null, v.price, v.price_type, v.unit, v.cond, v.upazila, v.area, JSON.stringify(v.attrs), v.phone, v.whatsapp, status, now, l.id);
        photos.attach(l.id, l.user_id, v.photos); const r = get(l.id); indexListing(db, r); return r;
      });
      if (dropped && status === 'active') for (const f of db.all('SELECT user_id FROM favorites WHERE listing_id = ? AND user_id <> ?', l.id, l.user_id)) notify.add(f.user_id, 'price', { title: v.title }, `/ad/${l.id}`);
      return row;
    },
    /** Owner actions: sold, pause, resume, renew. Returns false when the ad is not in a state that allows it. */
    move(l, action) {
      const now = nowSec(), live = l.status === 'active';
      if (action === 'sold' && (live || l.status === 'paused')) db.run("UPDATE listings SET status='sold', updated_at=? WHERE id=?", now, l.id);
      else if (action === 'pause' && live) db.run("UPDATE listings SET status='paused', updated_at=? WHERE id=?", now, l.id);
      else if (action === 'resume' && (l.status === 'paused' || l.status === 'sold')) db.run("UPDATE listings SET status='active', updated_at=?, expires_at=MAX(expires_at, ?) WHERE id=?", now, expiry(), l.id);
      // Back to the top of the list, once every three days.
      else if (action === 'renew' && live && (l.expires_at <= now || now - l.bumped_at >= 3 * DAY)) db.run('UPDATE listings SET bumped_at=?, expires_at=?, updated_at=? WHERE id=?', now, expiry(), now, l.id);
      else return false;
      return true;
    },
    async remove(l) { const ids = photos.of(l.id).map((p) => p.id); db.tx(() => { db.run('DELETE FROM listings_fts WHERE rowid = ?', l.id); db.run('DELETE FROM listings WHERE id = ?', l.id); }); await Promise.all(ids.map((id) => photos.removeFiles(id))); },
    approve(l) { db.run("UPDATE listings SET status='active', reason=NULL, bumped_at=?, expires_at=? WHERE id=?", nowSec(), expiry(), l.id); db.run("UPDATE reports SET status='closed' WHERE listing_id=?", l.id); notify.add(l.user_id, 'approved', { title: l.title }, `/ad/${l.id}`); announce(get(l.id)); },
    reject(l, reason) { const was = l.status; db.run("UPDATE listings SET status='rejected', reason=? WHERE id=?", reason, l.id); db.run("UPDATE reports SET status='closed' WHERE listing_id=?", l.id); notify.add(l.user_id, was === 'pending' ? 'rejected' : 'removed', { title: l.title, reason }, '/me'); },
    feature(l, days) { db.run('UPDATE listings SET featured_until=? WHERE id=?', days ? nowSec() + days * DAY : 0, l.id); if (days) notify.add(l.user_id, 'featured', { title: l.title }, `/ad/${l.id}`); },
    warnExpiring() { const from = nowSec() + 2 * DAY; const rows = db.all("SELECT * FROM listings WHERE status='active' AND expires_at BETWEEN ? AND ?", from, from + DAY); for (const l of rows) notify.add(l.user_id, 'expiring', { title: l.title }, '/me'); return rows.length; },
  };
}
export const kindLabel = (k, li) => KINDS[k].label[li];
