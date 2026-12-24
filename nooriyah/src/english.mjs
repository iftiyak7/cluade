// বাংলা পেজ থেকে English পেজ: তৈরি HTML-এর প্রতিটা লেখা english.txt-এ খুঁজে বদলে দেয়।
// একই নিয়ম PHP-তে: wordpress/theme/inc/english.php। একটা বদলালে অন্যটাও বদলাতে হবে।
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIGIT = '০১২৩৪৫৬৭৮৯';
export const ascii = (s) => s.replace(/[০-৯]/g, (d) => DIGIT.indexOf(d));
export const isBangla = (s) => /[\u0980-\u09F2\u09F4-\u09FE]/.test(s); // ৳ চিহ্ন দুই ভাষাতেই থাকে
/** একই লেখা দুইভাবে টাইপ করা থাকলেও (ড় বা ড+়, “ ” বা " ") যেন মেলে। */
export const fold = (s) => s
  .replace(/\u09DC/g, '\u09A1\u09BC').replace(/\u09DD/g, '\u09A2\u09BC').replace(/\u09DF/g, '\u09AF\u09BC')
  .replace(/\u09C7\u09BE/g, '\u09CB').replace(/\u09C7\u09D7/g, '\u09CC')
  .replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-')
  .replace(/[\s\u00A0]+/g, ' ').trim();
const NUM = /[০-৯0-9]+(?:[.,:][০-৯0-9]+)*/g;

/** "বাংলা = English" লাইনগুলো। সংখ্যা # হয়ে যায়, তাই দাম বা দিন বদলালেও মেলে। {} মানে যেকোনো কিছু। */
export const compile = (text) => {
  const words = {}; const shapes = []; const bad = [];
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('//')) return;
    const at = line.indexOf(' = ');
    if (at < 0) { bad.push(`${i + 1}: " = " নেই: ${line}`); return; }
    const bn = fold(line.slice(0, at)); let en = line.slice(at + 3).trim();
    if (isBangla(en)) bad.push(`${i + 1}: English-এ বাংলা: ${en}`);
    if (bn.includes('{}')) {
      if (bn.split('{}').length !== en.split(/\{\d?\}/).length) bad.push(`${i + 1}: {} সমান নয়: ${line}`);
      shapes.push([bn, en]);
      return;
    }
    (bn.match(NUM) || []).forEach((n, k) => {
      const was = en;
      en = en.replace(new RegExp(`(?<![\\d#])${ascii(n).replace(/\./g, '\\.')}(?!\\d)`), `{#${k}}`);
      if (en === was) bad.push(`${i + 1}: English-এ ${ascii(n)} নেই: ${line}`);
    });
    const key = bn.replace(NUM, '#');
    if (words[key] && words[key] !== en) bad.push(`${i + 1}: দুইবার: ${bn}`);
    words[key] = en;
  });
  if (bad.length) throw new Error(`english.txt:\n${bad.join('\n')}`);
  return { words, shapes };
};
export const { words, shapes } = compile(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'english.txt'), 'utf8'));
const rules = shapes.map(([bn, en]) => [new RegExp(`^${bn.split('{}').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)')}$`, 's'), en]);
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** English, না পেলে বাংলাটাই। */
export const english = (text) => {
  const s = fold(text);
  if (!isBangla(s)) return s;
  const nums = s.match(NUM) || [];
  const hit = words[s.replace(NUM, '#')];
  if (hit) return hit.replace(/\{#(\d+)\}/g, (_, i) => ascii(nums[i]));
  const plain = ascii(s);
  if (!isBangla(plain)) return plain;
  for (const [re, en] of rules) {
    const m = s.match(re);
    if (!m) continue;
    const got = m.slice(1).map(english);
    if (got.some(isBangla)) continue;
    let i = 0;
    const out = en.replace(/\{(\d?)\}/g, (_, n) => got[n ? n - 1 : i++]);
    return en.startsWith('{') ? upper(out) : out;
  }
  const parts = s.split(', ').map((x, i, all) => (all.length > 1 ? english(x) : x));
  return parts.length > 1 && !parts.some(isBangla) ? parts.join(', ') : text;
};

const decode = (s) => s.replace(/&(amp|lt|gt|quot|#0?39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"' })[e] || "'");
const encode = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const deep = (v) => (typeof v === 'string' ? english(v) : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v);
/** পুরো একটা পেজ। missing: যা অনুবাদ হয়নি। */
export const englishHtml = (html, missing = new Set()) => {
  const one = (raw) => {
    if (!isBangla(raw)) return raw.trim() === '।' ? '.' : raw; // লিংকের পরের একলা দাঁড়ি
    const out = english(decode(raw));
    if (isBangla(out)) { missing.add(fold(decode(raw))); return raw; }
    return `${raw.match(/^(?:\s|&nbsp;)*/)[0]}${encode(out)}${raw.match(/(?:\s|&nbsp;)*$/)[0]}`;
  };
  return html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<[^>]+>|[^<]+/g, (t) => {
    if (t.startsWith('<script type="application/ld+json">')) return t.replace(/>([\s\S]*)</, (_, j) => `>${JSON.stringify(deep(JSON.parse(j))).replace(/</g, '\\u003c')}<`);
    if (/^<(script|style|!--)/.test(t)) return t;
    if (t[0] !== '<') return one(t);
    return t.replace(/ (alt|aria-label|aria-roledescription|placeholder|content|data-l)="([^"]*)"/g, (_, k, v) => ` ${k}="${one(v)}"`)
      .replace(/(href="https:\/\/wa\.me\/\d+\?text=)([^"]*)"/, (_, a, v) => { const m = decodeURIComponent(v); const e = english(m); if (isBangla(e)) missing.add(m); return `${a}${encodeURIComponent(e)}"`; });
  });
};
