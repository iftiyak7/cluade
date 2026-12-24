import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { rm, access, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { token, nowSec, DAY } from './util.js';

sharp.cache({ memory: 48 }); sharp.concurrency(2);
export const MAX_PHOTOS = 10;
export const MAX_BYTES = 12 * 1024 * 1024;

/** Stores photos as WebP in two sizes. Re-encoding drops EXIF, so a home's GPS position never leaks. */
export function photoStore(db, dataDir) {
  const root = join(dataDir, 'photos'); mkdirSync(root, { recursive: true });
  const dir = (id) => join(root, id.slice(0, 2)), file = (id, size) => join(dir(id), `${id}-${size}`);
  const open = (buf) => sharp(buf, { limitInputPixels: 60e6, failOn: 'error' }).rotate();
  // Two at a time, so a burst of large photos cannot use up a small server's memory.
  let busy = 0; const waiting = [];
  async function turn(job) { if (busy >= 2) await new Promise((r) => waiting.push(r)); busy++; try { return await job(); } finally { busy--; waiting.shift()?.(); } }
  const removeFiles = (id) => Promise.all(['l.webp', 's.webp', 'og.jpg'].map((s) => rm(file(id, s), { force: true })));
  return {
    root,
    async add(buf, userId) {
      const meta = await sharp(buf).metadata().catch(() => null);
      if (!meta || !['jpeg', 'png', 'webp', 'heif', 'gif', 'avif'].includes(meta.format)) return null;
      const id = token(12).replace(/[^a-z0-9]/gi, 'x').toLowerCase() + Date.now().toString(36);
      mkdirSync(dir(id), { recursive: true });
      try {
        const big = await turn(async () => { const done = await open(buf).resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(file(id, 'l.webp')); await sharp(file(id, 'l.webp')).resize(520, 520, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toFile(file(id, 's.webp')); return done; });
        db.run('INSERT INTO photos(id, user_id, w, h, created_at) VALUES(?, ?, ?, ?, ?)', id, userId, big.width, big.height, nowSec());
        return { id, w: big.width, h: big.height };
      } catch { await removeFiles(id); return null; }
    },
    async avatar(buf) {
      const id = 'a' + token(12).replace(/[^a-z0-9]/gi, 'x').toLowerCase(); mkdirSync(dir(id), { recursive: true });
      try { await open(buf).resize(240, 240, { fit: 'cover' }).webp({ quality: 80 }).toFile(file(id, 's.webp')); return id; } catch { return null; }
    },
    /** 1200x630 JPEG for link previews on Facebook and WhatsApp, made the first time it is asked for. */
    async og(id) {
      const out = file(id, 'og.jpg');
      try { await access(out); } catch { const tmp = `${out}.${token(4)}.tmp`; await sharp(file(id, 'l.webp')).resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 80, mozjpeg: true }).toFile(tmp); await rename(tmp, out); }
      return out;
    },
    /** Makes `ids` the photos of an ad, in that order. Only the owner's own uploads can be attached. */
    attach(listingId, userId, ids) {
      const keep = [...new Set(ids)].slice(0, MAX_PHOTOS).filter((id) => db.one('SELECT 1 AS ok FROM photos WHERE id = ? AND user_id = ? AND (listing_id IS NULL OR listing_id = ?)', id, userId, listingId));
      const gone = db.all('SELECT id FROM photos WHERE listing_id = ?', listingId).map((r) => r.id).filter((id) => !keep.includes(id));
      for (const id of gone) db.run('DELETE FROM photos WHERE id = ?', id);
      keep.forEach((id, i) => db.run('UPDATE photos SET listing_id = ?, pos = ? WHERE id = ?', listingId, i, id));
      gone.forEach((id) => removeFiles(id).catch(() => {}));
      return keep;
    },
    of: (listingId) => db.all('SELECT * FROM photos WHERE listing_id = ? ORDER BY pos', listingId),
    async removeAll(ids) { for (const id of ids) { db.run('DELETE FROM photos WHERE id = ?', id); await removeFiles(id); } },
    removeFiles,
    async sweep() { const old = db.all('SELECT id FROM photos WHERE listing_id IS NULL AND created_at < ?', nowSec() - DAY).map((r) => r.id); await this.removeAll(old); return old.length; },
  };
}
export const photoUrl = (id, size = 's') => `/p/${id.slice(0, 2)}/${id}-${size}.webp`;
