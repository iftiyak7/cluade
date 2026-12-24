// Search over ads: Bangla, English and Banglish words, category fields, place and price.
import { CATEGORIES, SYNONYMS, getCat, getSub, KINDS } from './data/catalog.js';
import { UPAZILAS, getUpazila } from './data/places.js';
import { toEn, nowSec, parseNumber, oneLine } from './util.js';

export const norm = (s) => toEn(String(s ?? '').normalize('NFC')).toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, '').replace(/[^\p{L}\p{M}\p{N}.]+/gu, ' ').replace(/(?<!\d)\.|\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();

const synIndex = new Map();
for (const group of SYNONYMS) { const g = [...new Set(group.map(norm))]; for (const w of g) synIndex.set(w, g); }

/** The searchable text of one ad. */
export function docFor(l) {
  const s = getSub(l.sub), u = getUpazila(l.upazila), attrs = typeof l.attrs === 'string' ? JSON.parse(l.attrs) : l.attrs;
  const parts = [l.title, l.descr, l.area, ...(u?.name ?? []), 'jashore jessore যশোর'];
  if (s) parts.push(...s.name, ...s.cat.name, s.words, s.cat.words, ...(KINDS[l.kind]?.label ?? []));
  for (const f of s?.fields ?? []) {
    const v = attrs[f.id]; if (v === undefined) continue;
    const o = f.options?.find((x) => x.v === v);
    parts.push(...(o ? o.label : [v]), ...(f.unit ? f.unit.map((n) => `${v}${n}`) : []));
  }
  return ` ${norm(parts.join(' '))} `;
}
export function indexListing(db, l) { db.run('DELETE FROM listings_fts WHERE rowid = ?', l.id); db.run('INSERT INTO listings_fts(rowid, doc) VALUES(?, ?)', l.id, docFor(l)); }

const FILLER = new Set(['for', 'sale', 'the', 'in', 'a', 'of', 'এর', 'ও', 'the', 'in', 'এ', 'টা', 'টি', 'বিক্রি', 'bikri', 'বিক্রয়', 'চাই', 'chai', 'lagbe', 'লাগবে']);
// Every word the catalogue knows, to repair small typing mistakes ("yamha", "zomi").
const vocabulary = [...new Set([...SYNONYMS.flat(), ...CATEGORIES.flatMap((c) => [c.words, ...c.name, ...c.subs.flatMap((s) => [s.words, ...s.name, ...s.fields.flatMap((f) => f.suggest ?? [])])])].flatMap((t) => norm(t).split(' ')))].filter((w) => [...w].length >= 4 && !/^\d/.test(w));
/** Edit distance with swapped neighbours counted once; stops at `max`. */
function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) { row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1); }
    if (Math.min(...row) > max) return max + 1;
    before = prev; prev = row;
  }
  return prev[b.length];
}
/** The query with unknown words replaced by the closest known one, or null when nothing changes. */
export function repair(q) {
  let changed = false;
  const words = norm(q).split(' ').slice(0, 8).map((w) => {
    const a = [...w]; if (a.length < 4 || /\d/.test(w) || synIndex.has(w) || FILLER.has(w)) return w;
    let best = a.length >= 6 ? 2 : 1, found = null;
    for (const v of vocabulary) { const d = distance(a, [...v], best); if (d === 0) return w; if (d <= best && (d < best || !found)) { best = d; found = v; } }
    if (found) changed = true; return found ?? w;
  });
  return changed ? words.join(' ') : null;
}
/** Splits a query into groups; an ad must match one word of every group. */
export function queryGroups(q) {
  let words = norm(q).split(' ').filter(Boolean).slice(0, 8);
  const useful = words.filter((w) => !FILLER.has(w)); if (useful.length) words = useful;
  return words.map((w) => synIndex.get(w) ?? [w]);
}
function groupClause(group, p) {
  const long = group.filter((w) => [...w].length >= 3), short = group.filter((w) => [...w].length < 3);
  const or = [];
  if (long.length) { or.push('l.id IN (SELECT rowid FROM listings_fts WHERE listings_fts MATCH ?)'); p.push(long.map((w) => `"${w.replace(/"/g, '')}"`).join(' OR ')); }
  for (const w of short) { or.push('l.id IN (SELECT rowid FROM listings_fts WHERE doc LIKE ?)'); p.push(`% ${w.replace(/[%_]/g, '')}%`); }
  return `(${or.join(' OR ')})`;
}

export const SORTS = { new: ['নতুন আগে', 'Newest first'], low: ['কম দাম আগে', 'Lowest price'], high: ['বেশি দাম আগে', 'Highest price'] };
export const PAGE = 24;

/** Turns a query string object into a clean filter; unknown values are dropped. */
export function parseFilter(q) {
  const f = { q: oneLine(q.q, 80), attrs: {} };
  const s = getSub(q.sub), c = s?.cat ?? getCat(q.cat);
  if (c) f.cat = c.id; if (s) f.sub = s.id;
  if (getUpazila(q.upazila)) f.upazila = q.upazila;
  if (KINDS[q.kind]) f.kind = q.kind;
  if (q.cond === 'new' || q.cond === 'used') f.cond = q.cond;
  for (const k of ['min', 'max']) { const n = parseNumber(q[k]); if (n !== null && Number.isFinite(n) && n >= 0) f[k] = Math.floor(n); }
  if (q.photo === '1') f.photo = 1;
  if (SORTS[q.sort] && q.sort !== 'new') f.sort = q.sort;
  for (const field of s?.fields ?? []) {
    if (!field.filter) continue;
    if (field.type === 'number') for (const e of ['min', 'max']) { const n = parseNumber(q[`${field.id}_${e}`]); if (n !== null && Number.isFinite(n)) f.attrs[`${field.id}_${e}`] = n; }
    else if (field.type === 'select') { if (field.options.some((o) => o.v === q[field.id])) f.attrs[field.id] = q[field.id]; } else { const v = oneLine(q[field.id], 40); if (v) f.attrs[field.id] = v; }
  }
  return f;
}
export function filterToQuery(f, change = {}) {
  const { attrs, ...rest } = f; const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...rest, ...attrs, ...change })) if (v !== undefined && v !== null && v !== '') p.set(k, v);
  const s = p.toString(); return s ? `/search?${s}` : '/search';
}

function where(f, { any = false } = {}) {
  const w = ["l.status = 'active'", 'l.expires_at > ?'], p = [nowSec()];
  if (f.sub) { w.push('l.sub = ?'); p.push(f.sub); } else if (f.cat) { w.push('l.cat = ?'); p.push(f.cat); }
  if (f.upazila) { w.push('l.upazila = ?'); p.push(f.upazila); }
  if (f.kind) { w.push('l.kind = ?'); p.push(f.kind); }
  if (f.cond) { w.push('l.cond = ?'); p.push(f.cond); }
  if (f.min !== undefined) { w.push('l.price >= ?'); p.push(f.min); }
  if (f.max !== undefined) { w.push('l.price <= ?'); p.push(f.max); }
  if (f.photo) w.push('EXISTS (SELECT 1 FROM photos ph WHERE ph.listing_id = l.id)');
  for (const [k, v] of Object.entries(f.attrs ?? {})) {
    const m = k.match(/^(\w+)_(min|max)$/), id = m ? m[1] : k; // ids come from the catalogue, never from the visitor
    if (m) { w.push(`CAST(json_extract(l.attrs, '$.${id}') AS REAL) ${m[2] === 'min' ? '>=' : '<='} ?`); p.push(v); }
    else if (getSub(f.sub)?.fields.find((x) => x.id === id)?.type === 'text') { w.push(`json_extract(l.attrs, '$.${id}') LIKE ? ESCAPE '\\'`); p.push(`%${v.replace(/[\\%_]/g, '\\$&')}%`); }
    else { w.push(`json_extract(l.attrs, '$.${id}') = ?`); p.push(v); }
  }
  const groups = queryGroups(f.q ?? '');
  if (groups.length) { const parts = groups.map((g) => groupClause(g, p)); w.push(any ? `(${parts.join(' OR ')})` : parts.join(' AND ')); }
  return { sql: w.join(' AND '), p, groups: groups.length };
}

export const CARD_COLS = `l.*, (SELECT ph.id FROM photos ph WHERE ph.listing_id = l.id ORDER BY ph.pos LIMIT 1) AS photo, (SELECT COUNT(*) FROM photos ph WHERE ph.listing_id = l.id) AS photo_count`;

export function search(db, f, page = 1, size = PAGE) {
  const order = { low: 'l.price IS NULL, l.price ASC, l.bumped_at DESC', high: 'l.price DESC, l.bumped_at DESC' }[f.sort] ?? '(l.featured_until > unixepoch()) DESC, l.bumped_at DESC, l.id DESC';
  const run = (o) => { const { sql, p, groups } = where(f, o); const total = db.one(`SELECT COUNT(*) AS n FROM listings l WHERE ${sql}`, ...p).n; return { total, groups, rows: total ? db.all(`SELECT ${CARD_COLS} FROM listings l WHERE ${sql} ORDER BY ${order} LIMIT ? OFFSET ?`, ...p, size, (page - 1) * size) : [] }; };
  const exact = run();
  const fixed = !exact.total && f.q ? repair(f.q) : null;
  if (fixed) { const again = search(db, { ...f, q: fixed }, page, size); if (again.total && !again.near) return { ...again, fixed }; }
  // Nothing matched every word: show ads that match some of them, and say so.
  if (!exact.total && exact.groups > 1) { const near = run({ any: true }); return { ...near, near: near.total > 0 }; }
  return exact;
}
/** True when a new ad belongs in a saved search. */
export function matches(db, f, id) { const { sql, p } = where(f); return !!db.one(`SELECT 1 AS ok FROM listings l WHERE ${sql} AND l.id = ?`, ...p, id); }

export function counts(db) {
  const now = nowSec(), live = "status = 'active' AND expires_at > ?";
  const by = (col) => Object.fromEntries(db.all(`SELECT ${col} AS k, COUNT(*) AS n FROM listings WHERE ${live} GROUP BY ${col}`, now).map((r) => [r.k, r.n]));
  const upazila = by('upazila');
  return { cat: by('cat'), sub: by('sub'), upazila, total: Object.values(upazila).reduce((a, b) => a + b, 0) };
}

/** Category and brand names that begin with what was typed. */
export function suggest(db, q, lang) {
  const n = norm(q); if (!n) return [];
  const li = lang === 'bn' ? 0 : 1, out = [];
  const starts = (s) => ` ${norm(s)}`.includes(` ${n}`), syn = synIndex.get(n) ?? [];
  for (const c of CATEGORIES) for (const s of c.subs) if (starts([...s.name, s.words].join(' ')) || syn.some((w) => ` ${norm(s.words)} `.includes(` ${w} `))) out.push({ text: s.name[li], in: c.name[li], url: `/search?sub=${s.id}` });
  for (const u of UPAZILAS) if (starts(u.name.join(' '))) out.push({ text: u.name[li], in: lang === 'bn' ? 'এলাকা' : 'Area', url: `/search?upazila=${u.id}` });
  const rows = [...n].length >= 3 ? db.all("SELECT l.title, l.id FROM listings l WHERE l.status = 'active' AND l.expires_at > ? AND l.id IN (SELECT rowid FROM listings_fts WHERE listings_fts MATCH ?) ORDER BY l.bumped_at DESC LIMIT 30", nowSec(), `"${n.replace(/"/g, '')}"`) : [];
  for (const r of rows) if (starts(r.title) && out.length < 8) out.push({ text: r.title, in: lang === 'bn' ? 'বিজ্ঞাপন' : 'Ad', url: `/ad/${r.id}` });
  return out.slice(0, 8);
}
