// Sample ads to see how a full market looks. Every person here is marked demo, so demo:clear removes them all.
import { readFileSync } from 'node:fs';
import { listingService } from '../src/listings.js';
import { getSub } from '../src/data/catalog.js';
import { nowSec, token } from '../src/util.js';

const P = (n) => readFileSync(new URL(`./photos/${n}.webp`, import.meta.url));
const PEOPLE = [['নমুনা বিক্রেতা রফিক', 'sadar'], ['নমুনা বিক্রেতা শিউলি', 'jhikargachha'], ['নমুনা বিক্রেতা তানভীর', 'sharsha'], ['নমুনা বিক্রেতা মিতু', 'keshabpur'], ['নমুনা বিক্রেতা হাসান', 'manirampur']];
// sub, kind, title, price, unit, price type, condition, upazila, area, attrs, photos, minutes ago, extra
const ADS = [
  ['flat', 'rent', 'উপশহরে ৩ বেডের ফ্ল্যাট ভাড়া', 14000, 'month', 'negotiable', null, 'sadar', 'উপশহর', { beds: '3', baths: '2', size: 1250, floor: '৪র্থ তলা', lift: 'yes' }, ['house-balcony', 'bed', 'sofa'], 12, { featured: 1 }],
  ['motorbike', 'sell', 'Yamaha R15 V3, এক হাতে চালানো', 325000, 'total', 'negotiable', 'used', 'sadar', 'দড়াটানা', { brand: 'Yamaha', model: 'R15 V3', year: 2021, km: 18500, cc: 155, papers: 'ok' }, ['bike-black', 'bike-blue'], 25, { featured: 1 }],
  ['phone', 'sell', 'Samsung Galaxy A54, বক্সসহ', 27500, 'total', 'fixed', 'used', 'sadar', 'মনিহার', { brand: 'Samsung', model: 'A54', ram: '8', storage: '256', box: 'both', warranty: 'no' }, ['phone-android'], 34],
  ['cattle', 'sell', 'শাহীওয়াল ষাঁড়, খামারে পালা', 145000, 'total', 'negotiable', null, 'keshabpur', 'মঙ্গলকোট', { breed: 'শাহীওয়াল', weight: 280, age: '২ বছর', sex: 'bull' }, ['cow', 'cow-face'], 48],
  ['flowers', 'sell', 'গদখালীর তাজা জারবেরা', 1200, 'hajar', 'fixed', null, 'jhikargachha', 'গদখালী', { flower: 'জারবেরা', qty: 'প্রতিদিন ৫ হাজার পর্যন্ত' }, ['gerbera', 'gerbera-white'], 55],
  ['land', 'sell', 'চাঁচড়া মোড়ের কাছে ৫ শতক আবাসিক জমি', 850000, 'shotok', 'negotiable', null, 'sadar', 'চাঁচড়া', { land: 5, use: 'home', road: 16 }, ['house-veranda'], 70, { featured: 1 }],
  ['laptop', 'sell', 'Lenovo ThinkPad E14, i5 11th gen', 48000, 'total', 'negotiable', 'used', 'sadar', 'যবিপ্রবি এলাকা', { brand: 'Lenovo', model: 'ThinkPad E14', cpu: 'Core i5-1135G7', ram: '16', disk: '512GB SSD' }, ['laptop-red'], 95],
  ['furniture', 'sell', 'চামড়ার সিঙ্গেল সোফা, প্রায় নতুন', 8500, 'total', 'negotiable', 'used', 'sadar', 'ঘোপ', { material: 'সেগুন ও রেক্সিন' }, ['sofa', 'armchair'], 120],
  ['goat', 'sell', 'ব্ল্যাক বেঙ্গল ও যমুনাপারি ছাগল', 12500, 'piece', 'negotiable', null, 'manirampur', 'রাজগঞ্জ', { breed: 'যমুনাপারি', weight: 22, age: '১৪ মাস' }, ['goats'], 150],
  ['fridge', 'sell', 'Walton ফ্রিজ ২১৩ লিটার', 17000, 'total', 'fixed', 'used', 'abhaynagar', 'নওয়াপাড়া', { brand: 'Walton', litre: 213, warranty: 'yes' }, ['fridge'], 180, { old: 19500 }],
  ['mess', 'rent', 'এমএম কলেজের পাশে ছেলেদের মেসে সিট', 2200, 'month', 'fixed', null, 'sadar', 'খড়কি', { for: 'm', seat: 'double', meal: 'no' }, [], 200],
  ['kantha', 'sell', 'হাতে সেলাই নকশি কাঁথা, ডাবল', 4500, 'piece', 'fixed', null, 'sadar', 'বেজপাড়া', { size: '৭ x ৬ ফুট' }, ['quilt'], 230],
  ['scooter', 'sell', 'Vespa স্কুটার, লাল', 168000, 'total', 'negotiable', 'used', 'sharsha', 'বেনাপোল', { brand: 'Vespa', model: 'VXL 150', year: 2020, km: 9200, papers: 'ok' }, ['scooter'], 260],
  ['tv', 'sell', 'Sony ৪৩ ইঞ্চি স্মার্ট টিভি', 31000, 'total', 'negotiable', 'used', 'jhikargachha', 'ঝিকরগাছা বাজার', { brand: 'Sony', inch: 43 }, ['tv'], 300],
  ['bicycle', 'sell', 'গিয়ার সাইকেল, ২৬ ইঞ্চি', 9500, 'total', 'negotiable', 'used', 'bagherpara', 'বাঘারপাড়া বাজার', { brand: 'Veloce', size: '26' }, ['bicycle'], 340],
  ['house', 'sell', 'বারান্দাসহ একতলা বাড়ি, ৮ শতক জমি', 6500000, 'total', 'negotiable', null, 'chaugachha', 'চৌগাছা বাজার', { beds: '4', baths: '2', land: 8, floors: '1' }, ['house-veranda', 'house-balcony'], 400],
  ['camera', 'sell', 'Sony A6000 লেন্সসহ', 42000, 'total', 'fixed', 'used', 'sadar', 'রেল রোড', { brand: 'Sony', model: 'A6000' }, ['camera'], 460],
  ['poultry', 'sell', 'দেশি মোরগ ও ডিম পাড়া মুরগি', 650, 'piece', 'fixed', null, 'keshabpur', 'পাঁজিয়া', { breed: 'দেশি', qty: '৪০টি' }, ['rooster', 'chickens'], 520],
  ['car', 'sell', 'হ্যাচব্যাক গাড়ি, সাদা, এলপিজি করা', 685000, 'total', 'negotiable', 'used', 'sadar', 'পালবাড়ি', { brand: 'Suzuki', model: 'Swift', year: 2012, km: 86000, fuel: 'lpg', gear: 'manual', papers: 'ok' }, ['car'], 600],
  ['machine', 'sell', 'Singer ইলেকট্রিক সেলাই মেশিন', 13500, 'total', 'negotiable', 'used', 'manirampur', 'মনিরামপুর বাজার', {}, ['sewing'], 700],
  ['gur', 'sell', 'খাঁটি খেজুরের পাটালি, নিজের গাছের রস', 550, 'kg', 'fixed', null, 'sadar', 'খাজুরা বাসস্ট্যান্ড', { type: 'patali', qty: '৬০ কেজি' }, [], 760],
  ['phone', 'sell', 'iPhone 11, ১২৮ জিবি', 36000, 'total', 'negotiable', 'used', 'sharsha', 'নাভারণ', { brand: 'Apple', model: 'iPhone 11', storage: '128', box: 'box' }, ['phone-ios'], 820],
  ['furniture', 'sell', 'কাঠের ৪ ড্রয়ারের চেস্ট', 6800, 'total', 'negotiable', 'used', 'sadar', 'পুরাতন কসবা', { material: 'মেহগনি' }, ['drawers'], 900],
  ['furniture', 'sell', 'তিন পাল্লার ওয়ারড্রব', 14500, 'total', 'negotiable', 'used', 'abhaynagar', 'রাজঘাট', { material: 'ওক বোর্ড' }, ['wardrobe'], 1000],
  ['tutor', 'offer', 'নবম-দশম গণিত ও পদার্থ পড়াই', 3000, 'month', 'negotiable', null, 'sadar', 'খড়কি', { subject: 'গণিত, পদার্থবিজ্ঞান' }, [], 1100],
  ['music', 'sell', 'অ্যাকুস্টিক গিটার, ব্যাগসহ', 7200, 'total', 'negotiable', 'used', 'sadar', 'ষষ্ঠীতলা', {}, ['guitar'], 1250],
  ['jewellery', 'sell', 'চামড়ার বেল্টের হাতঘড়ি', 3800, 'total', 'fixed', 'new', 'sadar', 'নিউ মার্কেট', {}, ['watch'], 1400],
  ['pets', 'sell', 'বিড়ালছানা, টিকা দেওয়া', 4000, 'total', 'negotiable', null, 'jhikargachha', 'পানিসারা', { breed: 'দেশি-পার্সিয়ান', age: '৩ মাস' }, ['cat'], 1600],
  ['flowers', 'sell', 'গ্লাডিওলাস, বিয়ের অর্ডার নিই', 14, 'piece', 'negotiable', null, 'jhikargachha', 'গদখালী', { flower: 'গ্লাডিওলাস' }, ['gladiolus'], 1800],
  ['flat', 'rent', 'মেয়েদের সাবলেট, দুই রুম', 6500, 'month', 'fixed', null, 'sadar', 'ধর্মতলা', { beds: '2', baths: '1', size: 700 }, ['bed'], 2000],
  ['furniture', 'sell', 'অফিস চেয়ার ও কাঠের টেবিল সেট', 9800, 'total', 'negotiable', 'used', 'sadar', 'আরবপুর', {}, ['office-chair', 'desk'], 2300],
  ['books', 'sell', 'পুরোনো বাংলা সাহিত্য সমগ্র, ৮ খণ্ড', 2400, 'total', 'fixed', 'used', 'sadar', 'লোন অফিস পাড়া', {}, ['books'], 2600],
  ['daily', 'hire', 'পিকআপ ড্রাইভার লাগবে', 16000, 'month', 'negotiable', null, 'abhaynagar', 'নওয়াপাড়া', {}, [], 2900],
  ['motorbike', 'want', '১ লাখের মধ্যে ১০০ সিসি বাইক চাই', 100000, 'total', 'negotiable', null, 'bagherpara', '', { cc: 100 }, [], 3300],
  ['laptop', 'sell', 'HP ল্যাপটপ, পড়াশোনার জন্য ভালো', 19500, 'total', 'negotiable', 'used', 'chaugachha', 'চৌগাছা বাজার', { brand: 'HP', ram: '8', disk: '256GB SSD' }, ['laptop-black'], 3800],
  ['motorbike', 'sell', 'Suzuki Gixxer 155, নীল', 198000, 'total', 'negotiable', 'used', 'manirampur', 'কুয়াদা', { brand: 'Suzuki', model: 'Gixxer 155', year: 2019, km: 31000, cc: 155, papers: 'ok' }, ['bike-blue'], 4400],
];
export async function addDemo(db, photos, settings) {
  if (db.one('SELECT 1 AS ok FROM users WHERE demo = 1')) return 0;
  const quiet = { add() {}, live() {}, push() {} }, service = listingService({ db, settings, photos, notify: quiet }), now = nowSec();
  const ids = PEOPLE.map(([name, upa], i) => Number(db.run('INSERT INTO users(phone, name, pass, upazila, about, verified, demo, created_at, seen_at) VALUES(?, ?, ?, ?, ?, ?, 1, ?, ?)', `0130000000${i}`, name, `x$${token(8)}`, upa, 'এটি একটি নমুনা অ্যাকাউন্ট।', 0, now - (200 + i * 40) * 86400, now).lastInsertRowid));
  let n = 0;
  for (const [sub, kind, title, price, unit, price_type, cond, upazila, area, attrs, pics, ago, extra = {}] of ADS) {
    const at = PEOPLE.findIndex((p) => p[1] === upazila), uid = ids[at === -1 ? n % ids.length : at], got = [];
    for (const p of pics) got.push((await photos.add(P(p), uid)).id);
    const l = service.create({ id: uid, role: 'admin' }, { sub, cat: getSub(sub).cat.id, kind, title, descr: 'এটি একটি নমুনা বিজ্ঞাপন, সাইট কেমন দেখায় তা বোঝার জন্য। আসল জিনিস নয়, তাই ফোন করবেন না।', price, price_type, unit, cond, upazila, area, attrs, phone: '01300000000', whatsapp: n % 2, photos: got });
    const t = now - ago * 60; db.run('UPDATE listings SET created_at = ?, bumped_at = ?, updated_at = ?, featured_until = ?, old_price = ? WHERE id = ?', t, t, t, extra.featured ? now + 30 * 86400 : 0, extra.old ?? null, l.id); n++;
  }
  return n;
}
