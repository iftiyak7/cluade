import { scrypt, randomBytes, timingSafeEqual, randomInt } from 'node:crypto';
import { promisify } from 'node:util';
import { token, sha256, nowSec, DAY } from './util.js';

const kdf = promisify(scrypt);
const COST = { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 };
export async function hashPassword(pw) { const salt = randomBytes(16); return `s1$${salt.toString('base64')}$${(await kdf(pw.normalize('NFC'), salt, 32, COST)).toString('base64')}`; }
export async function checkPassword(pw, stored) {
  const [v, salt, hash] = String(stored).split('$'); if (v !== 's1' || !hash) return false;
  return timingSafeEqual(await kdf(String(pw).normalize('NFC'), Buffer.from(salt, 'base64'), 32, COST), Buffer.from(hash, 'base64'));
}
let decoy; // same work for an unknown number, so timing does not reveal who has an account
export async function login(db, phone, pw) {
  const u = phone && db.one('SELECT * FROM users WHERE phone = ?', phone);
  const ok = await checkPassword(pw, u ? u.pass : (decoy ??= await hashPassword(token())));
  return u && ok ? u : null;
}

export const SESSION_DAYS = 90;
export function startSession(db, userId) { const id = token(), now = nowSec(); db.run('INSERT INTO sessions(id, user_id, created_at, expires_at) VALUES(?, ?, ?, ?)', sha256(id), userId, now, now + SESSION_DAYS * DAY); return id; }
export function readSession(db, id) {
  if (!id || id.length > 100) return null;
  const now = nowSec(), key = sha256(id);
  const u = db.one('SELECT u.*, s.expires_at AS session_expires FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?', key, now);
  if (!u || u.banned) return null;
  if (now - u.seen_at > 300) db.run('UPDATE users SET seen_at = ? WHERE id = ?', now, u.id);
  if (u.session_expires - now < (SESSION_DAYS - 7) * DAY) { db.run('UPDATE sessions SET expires_at = ? WHERE id = ?', now + SESSION_DAYS * DAY, key); u.renew = true; }
  return u;
}
export const endSession = (db, id) => id && db.run('DELETE FROM sessions WHERE id = ?', sha256(id));
export const endAllSessions = (db, userId, keep) => db.run('DELETE FROM sessions WHERE user_id = ? AND id <> ?', userId, keep ? sha256(keep) : '');

/** Fixed-window counters in memory. One server process, so no shared store is needed. */
export function rateLimiter() {
  const hits = new Map();
  setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.until < t) hits.delete(k); }, 60_000).unref();
  return (key, max, seconds) => { const t = Date.now(); let h = hits.get(key); if (!h || h.until < t) hits.set(key, (h = { n: 0, until: t + seconds * 1000 })); return ++h.n <= max; };
}

/* One-time codes by SMS. Only used when SMS_URL is configured. */
const OTP_TTL = 600;
export function createOtp(db, phone, purpose, payload = {}) {
  const code = String(randomInt(100000, 1000000));
  db.run('INSERT INTO otps(phone, purpose, code, payload, tries, expires_at) VALUES(?, ?, ?, ?, 0, ?) ON CONFLICT(phone, purpose) DO UPDATE SET code = excluded.code, payload = excluded.payload, tries = 0, expires_at = excluded.expires_at', phone, purpose, sha256(code + phone), JSON.stringify(payload), nowSec() + OTP_TTL);
  return code;
}
export function useOtp(db, phone, purpose, code) {
  const o = db.one('SELECT * FROM otps WHERE phone = ? AND purpose = ? AND expires_at > ?', phone, purpose, nowSec());
  if (!o || o.tries >= 5) return null;
  if (o.code !== sha256(String(code) + phone)) { db.run('UPDATE otps SET tries = tries + 1 WHERE phone = ? AND purpose = ?', phone, purpose); return null; }
  db.run('DELETE FROM otps WHERE phone = ? AND purpose = ?', phone, purpose);
  return JSON.parse(o.payload);
}
export async function sendSms(urlTemplate, phone, message, log) {
  const url = urlTemplate.replaceAll('{phone}', encodeURIComponent('88' + phone)).replaceAll('{message}', encodeURIComponent(message));
  try { const r = await fetch(url, { signal: AbortSignal.timeout(10_000) }); if (!r.ok) throw new Error(`gateway answered ${r.status}`); return true; } catch (e) { log?.error({ err: e.message }, 'sms failed'); return false; }
}
