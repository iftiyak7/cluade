// The eight upazilas of Jashore district, with well-known areas to suggest while posting.
import { readFileSync } from 'node:fs';
export const UPAZILAS = [
  { id: 'sadar', name: ['যশোর সদর', 'Jashore Sadar'], short: ['সদর', 'Sadar'], areas: ['দড়াটানা', 'মনিহার', 'নিউ মার্কেট', 'পালবাড়ি', 'চাঁচড়া', 'ধর্মতলা', 'আরবপুর', 'রেল রোড', 'রেলগেট', 'ঘোপ', 'বারান্দীপাড়া', 'উপশহর', 'শেখহাটি', 'বেজপাড়া', 'পুরাতন কসবা', 'খড়কি', 'ষষ্ঠীতলা', 'লোন অফিস পাড়া', 'মুড়লী', 'খাজুরা বাসস্ট্যান্ড', 'চুড়ামনকাটি', 'রূপদিয়া', 'বসুন্দিয়া', 'সাতমাইল', 'যবিপ্রবি এলাকা', 'ক্যান্টনমেন্ট'] },
  { id: 'jhikargachha', name: ['ঝিকরগাছা', 'Jhikargachha'], short: ['ঝিকরগাছা', 'Jhikargachha'], areas: ['গদখালী', 'ঝিকরগাছা বাজার', 'পানিসারা', 'বাঁকড়া', 'ছুটিপুর', 'নাভারণ'] },
  { id: 'sharsha', name: ['শার্শা', 'Sharsha'], short: ['শার্শা', 'Sharsha'], areas: ['বেনাপোল', 'নাভারণ', 'বাগআঁচড়া', 'জামতলা', 'গোগা', 'শার্শা বাজার'] },
  { id: 'chaugachha', name: ['চৌগাছা', 'Chaugachha'], short: ['চৌগাছা', 'Chaugachha'], areas: ['চৌগাছা বাজার', 'সিংহঝুলী', 'পাশাপোল', 'হাকিমপুর'] },
  { id: 'bagherpara', name: ['বাঘারপাড়া', 'Bagherpara'], short: ['বাঘারপাড়া', 'Bagherpara'], areas: ['বাঘারপাড়া বাজার', 'নারিকেলবাড়িয়া', 'খাজুরা', 'চাড়াভিটা'] },
  { id: 'abhaynagar', name: ['অভয়নগর', 'Abhaynagar'], short: ['অভয়নগর', 'Abhaynagar'], areas: ['নওয়াপাড়া', 'চেঙ্গুটিয়া', 'রাজঘাট', 'সুন্দলী'] },
  { id: 'manirampur', name: ['মনিরামপুর', 'Manirampur'], short: ['মনিরামপুর', 'Manirampur'], areas: ['মনিরামপুর বাজার', 'রাজগঞ্জ', 'নেহালপুর', 'কুয়াদা'] },
  { id: 'keshabpur', name: ['কেশবপুর', 'Keshabpur'], short: ['কেশবপুর', 'Keshabpur'], areas: ['কেশবপুর বাজার', 'সাগরদাঁড়ি', 'মঙ্গলকোট', 'পাঁজিয়া'] },
];
const index = new Map(UPAZILAS.map((u) => [u.id, u]));
export const getUpazila = (id) => index.get(id);
export const MAP = JSON.parse(readFileSync(new URL('./map.json', import.meta.url), 'utf8'));
