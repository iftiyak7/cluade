import { randomBytes, createHash } from 'node:crypto';

/* ---------- HTML ---------- */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
export const raw = (s) => new Raw(String(s));
const put = (v) => (v === null || v === undefined || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join('') : esc(v));
/** Tagged template that escapes every value; nested templates and arrays pass through. */
export const html = (strings, ...values) => new Raw(strings.reduce((out, s, i) => out + s + (i < values.length ? put(values[i]) : ''), ''));
/** JSON that is safe inside a <script> element. */
export const jsonScript = (v) => raw(JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));

/* ---------- Ids ---------- */
export const token = (n = 32) => randomBytes(n).toString('base64url');
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');

/* ---------- Digits, phones, text ---------- */
const BN = '০১২৩৪৫৬৭৮৯';
export const toBn = (s) => String(s).replace(/\d/g, (d) => BN[d]);
export const toEn = (s) => String(s ?? '').replace(/[০-৯]/g, (d) => BN.indexOf(d));
/** '+880 1712-345678', '০১৭১২৩৪৫৬৭৮' and '1712345678' all become '01712345678'; anything else is null. */
export function normalizePhone(input) {
  let p = toEn(input).replace(/[^\d]/g, '');
  if (p.startsWith('00880')) p = p.slice(4); else if (p.startsWith('880')) p = p.slice(2);
  if (p.length === 10 && p.startsWith('1')) p = '0' + p;
  return /^01[3-9]\d{8}$/.test(p) ? p : null;
}
export const cleanText = (s, max) => String(s ?? '').normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max);
export const oneLine = (s, max) => cleanText(s, max * 2).replace(/\s+/g, ' ').slice(0, max);
export function parseNumber(s) {
  const t = toEn(s).replace(/[,\s৳]/g, '');
  if (t === '') return null;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}
export const slugify = (s) => String(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60);
/** Only same-site paths are followed after sign-in. */
export const safeNext = (s, fallback = '/') => (typeof s === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(s) && s.length < 500 ? s : fallback);

/* ---------- Money and time ---------- */
/** 1250000 -> 12,50,000 */
export function groupBd(n) {
  const [i, f] = String(n).split('.');
  const head = i.slice(0, -3), tail = i.slice(-3);
  return (head ? head.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + tail + (f ? '.' + f : '');
}
const trim = (n) => String(Math.floor(n * 100 + 1e-6) / 100);
/** Short, spoken form: 1250000 -> '12.5 লাখ'. Only shortens when no taka are lost. */
export function shortMoney(n, lang) {
  const say = (v, bn, en) => (lang === 'bn' ? `${toBn(v)} ${bn}` : `${v} ${en}`);
  if (n >= 1e7 && n % 1e5 === 0) return say(trim(n / 1e7), 'কোটি', 'crore');
  if (n >= 1e5 && n % 1e3 === 0) return say(trim(n / 1e5), 'লাখ', 'lakh');
  return lang === 'bn' ? toBn(groupBd(n)) : groupBd(n);
}
export const nowSec = () => Math.floor(Date.now() / 1000);
export const DAY = 86400;
export function timeAgo(sec, lang, now = nowSec()) {
  const d = Math.max(0, now - sec);
  const f = (n, bn, en) => (lang === 'bn' ? `${toBn(n)} ${bn} আগে` : `${n} ${en}${n === 1 ? '' : 's'} ago`);
  if (d < 60) return lang === 'bn' ? 'এইমাত্র' : 'just now';
  if (d < 3600) return f(Math.floor(d / 60), 'মিনিট', 'minute');
  if (d < DAY) return f(Math.floor(d / 3600), 'ঘণ্টা', 'hour');
  if (d < 30 * DAY) return f(Math.floor(d / DAY), 'দিন', 'day');
  return formatDate(sec, lang);
}
export const formatDate = (sec, lang, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { timeZone: 'Asia/Dhaka', ...opts }).format(new Date(sec * 1000));
export function formatClock(sec, lang) {
  const [h, m] = formatDate(sec, 'en', { hour: '2-digit', minute: '2-digit', hour12: false }).split(':').map(Number);
  const h12 = `${h % 12 || 12}:${String(m).padStart(2, '0')}`;
  if (lang !== 'bn') return `${h12} ${h < 12 ? 'am' : 'pm'}`;
  const part = h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  return `${part} ${toBn(h12)}`;
}
