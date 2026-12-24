// Admin commands:  create-admin PHONE [NAME] | set-password PHONE | demo:add | demo:clear | backup FILE | stats
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { rm } from 'node:fs/promises';
import { config } from './config.js';
import { openDb, settingsStore } from './db.js';
import { hashPassword, endAllSessions } from './auth.js';
import { normalizePhone, nowSec } from './util.js';
import { photoStore } from './photos.js';

const [cmd, ...args] = process.argv.slice(2);
const die = (m) => { console.error(m); process.exit(1); };
/** Password from ADMIN_PASSWORD, or typed without showing it. */
async function askPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  let mute = false; const out = new Writable({ write(chunk, _, cb) { if (!mute) process.stdout.write(chunk); cb(); } });
  const rl = createInterface({ input: process.stdin, output: out, terminal: true });
  const q = rl.question('Password (at least 8 characters, not shown): '); mute = true; const pw = await q; rl.close(); process.stdout.write('\n'); return pw;
}
const db = openDb(config.dataDir);
switch (cmd) {
  case 'create-admin': case 'set-password': {
    const phone = normalizePhone(args[0]); if (!phone) die(`Usage: ${cmd} 01XXXXXXXXX${cmd === 'create-admin' ? ' "Your name"' : ''}`);
    const u = db.one('SELECT * FROM users WHERE phone = ?', phone); if (cmd === 'set-password' && !u) die('No account has this number.');
    const pw = await askPassword(); if (pw.length < 8) die('Use at least 8 characters.');
    const pass = await hashPassword(pw), now = nowSec();
    if (cmd === 'set-password') { db.run('UPDATE users SET pass = ? WHERE id = ?', pass, u.id); endAllSessions(db, u.id); console.log('Password changed.'); } else if (u) { db.run("UPDATE users SET role = 'admin', pass = ?, verified = 1, banned = 0 WHERE id = ?", pass, u.id); endAllSessions(db, u.id); console.log(`${u.name} is now an admin.`); } else { db.run("INSERT INTO users(phone, name, pass, role, verified, created_at, seen_at) VALUES(?, ?, ?, 'admin', 1, ?, ?)", phone, args[1] || 'Admin', pass, now, now); console.log(`Admin created. Sign in with ${phone}.`); }
    break;
  }
  case 'demo:add': { const { addDemo } = await import('../demo/seed.js'); const n = await addDemo(db, photoStore(db, config.dataDir), settingsStore(db)); console.log(n ? `${n} sample ads added. Remove them with: demo:clear` : 'Sample ads are already there.'); break; }
  case 'demo:clear': {
    const files = db.all('SELECT p.id FROM photos p JOIN users u ON u.id = p.user_id WHERE u.demo = 1').map((r) => r.id), store = photoStore(db, config.dataDir);
    db.tx(() => { db.run('DELETE FROM listings_fts WHERE rowid IN (SELECT l.id FROM listings l JOIN users u ON u.id = l.user_id WHERE u.demo = 1)'); db.run('DELETE FROM users WHERE demo = 1'); });
    for (const id of files) await store.removeFiles(id); console.log(`Sample ads removed (${files.length} photos).`); break;
  }
  case 'backup': { if (!args[0]) die('Usage: backup FILE'); await rm(args[0], { force: true }); await db.backup(args[0]); console.log(`Database copied to ${args[0]}`); break; }
  case 'admins': console.log(db.one("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND banned = 0").n); break;
  case 'stats': console.log(db.one("SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM listings WHERE status = 'active') AS live_ads, (SELECT COUNT(*) FROM messages) AS messages")); break;
  default: die('Commands: create-admin PHONE [NAME] | set-password PHONE | demo:add | demo:clear | backup FILE | stats');
}
db.close();
