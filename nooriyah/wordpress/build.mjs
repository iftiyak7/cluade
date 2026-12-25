// NOORIYAH-এর WordPress থিম বানায়: node nooriyah/wordpress/build.mjs
// theme/ ফোল্ডারের PHP-র সাথে ../src থেকে ডিজাইন, ছবি আর পণ্যের লেখা জুড়ে nooriyah-theme.zip তৈরি করে।
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, categories, products, reviews, promise, normal } from '../src/data.mjs';
import { ICONS, JAR, waIcon } from '../src/icons.mjs';
import { SLIDES, CUTS, PROMOS } from '../src/home.mjs';
import { cats, live } from './map.mjs';
import { compile } from '../src/english.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', 'src');
// অন্য কোথাও বানাতে চাইলে: node nooriyah/wordpress/build.mjs /নতুন/ফোল্ডার (zip-টাও সেখানেই থাকে)
const to = process.argv[2] ? resolve(process.argv[2]) : here;
const dist = join(to, 'dist');
const zip = join(to, 'nooriyah-theme.zip');
const out = join(dist, 'nooriyah');
rmSync(dist, { recursive: true, force: true });
cpSync(join(here, 'theme'), out, { recursive: true, filter: (f) => !f.endsWith('woo.css') });
const assets = join(out, 'assets');
cpSync(join(src, 'fonts'), join(assets, 'fonts'), { recursive: true });

// ── ডিজাইন: একই CSS, সাথে WooCommerce-এর পাতার বাড়তি অংশ ──
const read = (f) => readFileSync(f, 'utf8');
// WooCommerce তার সংখ্যার ঘরে 'qty' নাম ব্যবহার করে, তাই ডিজাইনের + − বোতামের নাম থিমে 'step'
const css = read(join(src, 'site.css')).replace(/@import url\("\.\/([\w-]+\.css)"\);\n/g, (_, f) => read(join(src, f))).replace(/\.qty\b/g, '.step') + read(join(here, 'theme', 'assets', 'woo.css'));
// মন্তব্য আর বাড়তি ফাঁকা বাদ দিলে ফাইল ছোট হয়, কাজ একই থাকে
const min = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').replace(/\n+/g, '\n').replace(/([{};,])\n/g, '$1').replace(/ \{ /g, '{').replace(/; \}/g, '}').replace(/\s*\{\s*/g, '{').replace(/;\s+/g, ';').trim();
writeFileSync(join(assets, 'site.css'), min);
// ── স্ক্রিপ্ট: স্লাইডার আর খোঁজার নিয়ম ওয়েবসাইটের app.js থেকেই, যাতে দুই জায়গায় আলাদা না হয়ে যায় ──
const app = read(join(src, 'app.js'));
const shared = (name) => {
  const m = app.match(new RegExp(`// @shared ${name}:[^\\n]*\\n([\\s\\S]*?)\\n\\s*// @end`));
  if (!m) throw new Error(`app.js-এ @shared ${name} নেই`);
  return m[1];
};
writeFileSync(join(assets, 'app.js'), read(join(here, 'theme', 'assets', 'app.js')).replace(/^\s*\/\/ @use (\w+).*$/gm, (_, n) => shared(n)));

// ── ছবি: পণ্যের কাটা ছবি, স্লাইড আর লোগো ──
mkdirSync(join(assets, 'img'), { recursive: true });
readdirSync(join(src, 'img')).filter((f) => !/^share\./.test(f)).forEach((f) => cpSync(join(src, 'img', f), join(assets, 'img', f)));
const size = (name) => {
  const b = readFileSync(join(src, 'img', `${name}.webp`));
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
};

// ── জানা তথ্য PHP-তে ──
const php = (v, d = 1) => {
  const pad = '\t'.repeat(d);
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const rows = Array.isArray(v) ? v.map((x) => php(x, d + 1)) : Object.entries(v).map(([k, x]) => `${/^\d+$/.test(k) ? k : `'${k}'`} => ${php(x, d + 1)}`);
  const flat = `[ ${rows.join(', ')} ]`;
  return flat.length < 150 && !flat.includes('\n') ? flat : `[\n${rows.map((r) => `${pad}${r},\n`).join('')}${'\t'.repeat(d - 1)}]`;
};
const bySlug = (s) => products.find((p) => p.slug === s) || (() => { throw new Error(`data.mjs-এ নেই: ${s}`); })();
const pics = {};
const pic = (name) => { pics[name] = size(name); pics[`${name}-s`] = size(`${name}-s`); return name; };
const known = {
  products: Object.fromEntries(live.map(([id, image, title, slug, label]) => {
    const p = bySlug(slug);
    const s = label ? p.sizes.find((x) => x.label === label) : {};
    if (!s) throw new Error(`${slug}: এই সাইজ নেই: ${label}`);
    return [id, { family: slug, title, image, ...(label ? { size: label } : {}), pic: pic(s.img || p.img), high: s.h || p.size || 100 }];
  })),
  families: Object.fromEntries(products.map((p) => [p.slug, {
    name: p.name, en: p.en, find: p.find, lab: !!p.lab, pick: (p.sizes.find((s) => s.pick) || {}).label || '', short: p.short,
    facts: Object.fromEntries(['source', 'taste', 'use', 'keep', 'normal', 'warn'].filter((k) => p[k]).map((k) => [k, p[k]])), faq: p.faq,
  }])),
  cats: Object.fromEntries(categories.map((c) => {
    const [slug, was] = cats[c.id];
    const face = { honey: 'kalojira-honey-500', oil: 'mustard-oil-5l', gur: 'jhola-gur', spice: 'chilli', nuts: 'cashew', dates: 'ajwa', super: 'beetroot-powder' }[c.id];
    return [slug, { was, name: c.name, line: c.line, pic: pic(face), warm: ['honey', 'gur', 'dates'].includes(c.id) }];
  })),
  slides: SLIDES.map((s) => {
    const row = s.slug && live.find((l) => l[3] === s.slug && (!l[4] || s.slug !== 'mustard-oil' || l[4] === '৫ লিটার'));
    return { heading: s.h, text: s.p, button: s.go, product: row ? row[0] : 0, link: s.href ? (s.href.includes('#') ? cats[s.href.split('#')[1]][0] : 'shop') : '', pic: s.pic, cut: s.cut, alt: s.alt };
  }),
  promos: PROMOS.map((x) => ({ product: live.find((l) => l[3] === x.slug)[0], heading: x.h, text: x.p, pic: x.pic })),
  reviews: reviews.map((r) => ({ ...r, product: r.product ? live.find((l) => l[3] === r.product && (r.product !== 'mustard-oil' || l[4] === '৫ লিটার'))[0] : 0 })), promise, normal,
  cuts: CUTS, icons: ICONS, jar: JAR, wa: waIcon,
};
['logo-white', 'shelves', 'order-phone', ...PROMOS.map((x) => x.pic)].forEach((n) => { pics[n] = size(n); });
known.pics = pics;
known.site = Object.fromEntries(['phone', 'whatsapp', 'email', 'address', 'facebook', 'instagram', 'map', 'callHours'].map((k) => [k, site[k]]));
writeFileSync(join(out, 'inc', 'known.php'), `<?php\n// wordpress/build.mjs থেকে তৈরি, হাতে বদলাবেন না। দাম এখানে নেই: দাম, স্টক আর সাইজ সবসময় WooCommerce থেকে আসে।\ndefined( 'ABSPATH' ) || exit;\nreturn ${php(known)};\n`);

// ── English: ওয়েবসাইটের অভিধান আর থিমের বাড়তি লেখা একসাথে ──
const { words, shapes } = compile(`${read(join(src, 'english.txt'))}\n${read(join(here, 'english.txt'))}`);
writeFileSync(join(out, 'inc', 'words.php'), `<?php\n// wordpress/build.mjs থেকে তৈরি, হাতে বদলাবেন না। লেখাগুলো src/english.txt আর wordpress/english.txt-এ।\ndefined( 'ABSPATH' ) || exit;\nreturn ${php({ words, shapes })};\n`);

// ── zip ──
rmSync(zip, { force: true });
execFileSync('zip', ['-q', '-r', '-X', '-9', zip, 'nooriyah'], { cwd: dist });
console.log(`থিম তৈরি: nooriyah-theme.zip, ${Math.round(statSync(zip).size / 1024)} KB, CSS ${Math.round(min.length / 1024)} KB`);
