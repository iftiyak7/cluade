# NOORIYAH WordPress থিম

`nooriyah-theme.zip` ফাইলটাই থিম। WooCommerce লাগে। পণ্য, দাম, স্টক, ছবি আর অর্ডার আগের মতোই WooCommerce-এ থাকে, থিম সেগুলো বদলায় না।

## বসানোর নিয়ম

আগে স্টেজিং কপিতে বসান, সব ঠিক দেখলে আসল সাইটে।

1. **ব্যাকআপ:** Hostinger hPanel > Websites > Backups থেকে ফাইল আর ডাটাবেস দুটোরই ব্যাকআপ নিন।
2. **স্টেজিং কপি:** hPanel > WordPress > Staging থেকে সাইটের একটা কপি বানান। মেনুতে Staging না পেলে বিনামূল্যের "WP Staging" প্লাগইন দিয়েও কপি হয়। পরের ধাপগুলো ওই কপিতে করুন।
3. **আপলোড:** Appearance > Themes > Add New Theme > Upload Theme, `nooriyah-theme.zip` দিন, Install, তারপর Activate। ফাইলটা প্রায় ৫ MB, তাই আপলোড সীমা (upload_max_filesize) কমপক্ষে ৮ MB লাগবে।
4. **সেটআপ পেজ:** Appearance > NOORIYAH সেটআপ। কী ঠিক আছে আর কী বাকি, সেখানে লেখা থাকে। "যাচাই ও ফেরত", "আমাদের কথা" আর "যোগাযোগ" পেজ তিনটা ওখানকার বোতামে তৈরি হয়।
5. **টেস্ট অর্ডার:** ফোন থেকে একটা অর্ডার দিন, বাংলায় আর English-এ। WooCommerce > Orders-এ এলো কি না দেখুন, তারপর টেস্ট অর্ডারটা বাতিল করুন।
6. **আসল সাইট:** সব ঠিক থাকলে আসল সাইটে ধাপ ৩ থেকে ৫ আবার করুন।

ফিরে যেতে চাইলে Appearance > Themes থেকে WoodMart আবার Activate করুন। তাই WoodMart মুছবেন না।

নতুন সংস্করণও একই নিয়মে আপলোড হয়, WordPress তখন "Replace installed with uploaded" দেখাবে। আপনার লেখা, ছবি আর সেটিং থেকে যায়।

## স্টেজিংয়ে যা নিজে দেখে নেবেন

এগুলো আসল সাইটের প্লাগইনের সঙ্গে জড়িত, তাই আগে থেকে পরীক্ষা করা যায়নি।

- **Elementor Pro:** Templates > Theme Builder-এ পুরো সাইটের একটা Footer চালু আছে। দুটো ফুটার দেখালে ওটা বন্ধ করুন।
- **Modern Cart আর Chaty:** থিমেই ব্যাগ আর WhatsApp বোতাম আছে, তাই এ দুটো বন্ধ রাখাই ভালো। চালু রাখলেও ফোনের নিচের বার ঢাকে না।
- **Code Snippets:** ডান পাশের ভাসমান কার্ট (`nr-side-cart`) আর WoodMart স্লাইডারের কোড আছে। নতুন থিমে এগুলো লাগে না, বন্ধ করুন।
- **Checkout Field Editor:** ঘরের নাম নিজে বদলে থাকলে English পেজে সেগুলোর English লাগতে পারে।
- **PixelYourSite:** Meta Events Manager > Test Events-এ AddToCart আর Purchase আসছে কি না দেখুন।
- **CartFlows, আলাদা ল্যান্ডিং পেজ:** প্রতিটা একবার খুলে দেখুন।
- **ব্লগ পেজ:** `blog-2` পেজে WoodMart-এর উইজেট আছে, সেটা ফাঁকা দেখাবে। Settings > Reading থেকে সাধারণ Posts page বেছে দিন।

## দ্রুত রাখার জন্য

আসল সাইটের প্রতিটা পেজ একটা আলাদা PHP session চালু করে, তাই Hostinger-এর পেজ cache কাজ করে না। কোন প্লাগইন এটা করছে, সেটআপ পেজের "কোন প্লাগইন" বোতাম খুঁজে দেয়। ওটা বন্ধ বা ঠিক করলে তবেই পেজ cache কাজ করবে।

## কোনটা কোথায় বদলাবেন

| কী | কোথায় |
| --- | --- |
| দাম, স্টক, ছবি, নাম | Products > পণ্য |
| "কোথা থেকে", "স্বাদ", ল্যাবের চিহ্ন | Products > পণ্য > Product data > NOORIYAH ট্যাব |
| পণ্যের English নাম আর লেখা | একই NOORIYAH ট্যাবের নিচে |
| স্লাইড, ব্যানার, ফোন, রিভিউ | Appearance > Customize > NOORIYAH |
| বাকি English লেখা | Appearance > NOORIYAH সেটআপ > English ভার্সন |
| ডেলিভারি চার্জ | WooCommerce > Settings > Shipping |

## English ভার্সন

- ঠিকানা `/en/`। পণ্য, দাম, স্টক, ব্যাগ আর অর্ডার দুই ভাষায় একই।
- নতুন পণ্যে English নাম না দিলে সেটা English পেজেও বাংলায় দেখায়। কোনগুলো বাকি, সেটআপ পেজে তালিকা থাকে।
- পণ্যের লম্বা বাংলা বর্ণনা English পেজে দেখায় না, যতক্ষণ না NOORIYAH ট্যাবে "English-এ বিস্তারিত" লেখেন।
- বন্ধ করতে চাইলে Customize > NOORIYAH > দোকানের তথ্য > "English ভার্সন চালু" টিক তুলে দিন।
- TranslatePress, WPML বা Polylang চালু থাকলে থিমের English নিজে থেকেই বন্ধ থাকে।

## কোড বদলালে

`theme/` বদলে রিপোর মূল থেকে `node nooriyah/wordpress/build.mjs` চালান, নতুন `nooriyah-theme.zip` তৈরি হবে। নকশার CSS আর ছবি আসে `nooriyah/src/` থেকে, থিমের English লেখা `english.txt` আর `../src/english.txt` থেকে।
