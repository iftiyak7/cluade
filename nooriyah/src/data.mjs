// NOORIYAH দোকানের সব তথ্য এই এক ফাইলে।
// দাম, সাইজ, আগের দাম আর স্টক: nooriyah.com.bd থেকে, ২৪ ডিসেম্বর ২০২৬।
// সাইজের লাইন: g('১ কেজি', দাম, আগের দাম, { img, h, out, pick })
//   আগের দাম না থাকলে 0। img: এই সাইজের নিজের ছবি। h: তাকে কতটা উঁচু (শতাংশ)।
//   out: true মানে এই সাইজ স্টকে নেই। pick: true মানে তাকে এই সাইজটা দেখাবে।
// দাম null রাখলে সাইটে "দাম জেনে নিন" দেখায়। বদলানোর পর `node nooriyah/build.mjs` চালান।

export const site = {
  name: 'NOORIYAH',
  nameBn: 'নুরিয়াহ',
  url: 'https://nooriyah.com.bd',
  phone: '01753-612404',
  phoneIntl: '+8801753612404',
  whatsapp: '8801753612404',
  email: 'nooriyahhq@gmail.com',
  facebook: 'https://www.facebook.com/thenooriyah',
  instagram: 'https://www.instagram.com/thenooriyah',
  tiktok: 'https://www.tiktok.com/@thenooriyah',
  map: 'https://maps.app.goo.gl/Sy3BUtbgBPa8S6dw7',
  address: 'জামরুলতলা, যশোর সদর, যশোর',
  callHours: 'বিকাল ৫টা থেকে রাত ৯:৩০',
  // নিশ্চিত হলে বসান; null থাকলে সাইটে কিছু দাবি করা হয় না।
  deliveryTime: null, // যেমন { jashore: '১ থেকে ২ কার্যদিবস', outside: '২ থেকে ৫ কার্যদিবস' }
  deliveryCharge: { jashore: 0, outside: 110 }, // 0 মানে ফ্রি
  tradeLicence: null,
  labReports: {}, // যেমন { 'mustard-oil': 'img/lab-mustard-oil.webp' }
  tracking: false, // Meta Pixel বা Google Analytics বসালে true করুন, Privacy পেজ তখন সেটা বলে
};

export const categories = [
  { id: 'honey', name: 'মধু', line: 'ফুল আলাদা, তাই রং আর স্বাদও আলাদা।' },
  { id: 'oil', name: 'তেল', line: 'কাঠের ঘানির প্রথম চাপের সরিষার তেল, সাথে কালোজিরা ও অলিভ।' },
  { id: 'gur', name: 'গুড়', line: 'খেজুর রসের গুড়, আমাদের নিজেদের তত্ত্বাবধানে তৈরি।' },
  { id: 'spice', name: 'মসলা', line: 'রোজকার রান্নার গুঁড়া মসলা, ২৫০ ও ৫০০ গ্রামের জারে।' },
  { id: 'nuts', name: 'বাদাম ও বীজ', line: 'নাস্তা, পায়েস আর মিষ্টির জন্য।' },
  { id: 'dates', name: 'খেজুর', line: 'ইফতার, নাস্তা আর মেহমানদারির জন্য।' },
  { id: 'super', name: 'সুপার ফুড', line: 'শরবত, দই আর রোজকার রান্নায় মেশানোর জন্য।' },
];

const g = (label, price = null, was = 0, more = {}) => ({ label, price, ...(was > price ? { was } : {}), ...more });
const HONEY_USE = 'প্রতিদিন এক চামচ, সরাসরি বা কুসুম গরম পানির সাথে। খুব গরম পানি বা চায়ে মেশাবেন না।';
const HONEY_KEEP = 'শুকনো চামচ ব্যবহার করুন। মুখ বন্ধ করে রোদ থেকে দূরে রাখুন।';
const HONEY_NORMAL = 'শীতে জমে যাওয়া, উপরে সাদা ফেনা বা মৌসুমভেদে রঙের পার্থক্য। জমে গেলে বয়ামটা কুসুম গরম পানিতে রাখুন, আবার তরল হবে।';
const HONEY_WARN = 'এক বছরের কম বয়সী শিশুকে মধু খাওয়াবেন না।';
const DRY_KEEP = 'মুখ বন্ধ পাত্রে শুকনো, ঠান্ডা জায়গায় রাখুন।';
const SPICE_KEEP = 'মুখ বন্ধ করে শুকনো জায়গায় রাখুন।';
const COLOUR_NORMAL = 'রঙে হালকা পার্থক্য হতে পারে, কাঁচামাল প্রাকৃতিক বলে।';
const DATE_KEEP = 'মুখ বন্ধ পাত্রে ঠান্ডা জায়গায়, বেশিদিন রাখতে ফ্রিজে।';

// size = তাকে কতটা উঁচু দেখাবে (শতাংশ)। img না দিলে নাম দিয়ে তাকের লেবেল হয়।
export const products = [
  // ───── মধু
  {
    slug: 'litchi-honey', cat: 'honey', name: 'লিচু ফুলের মধু', en: 'Litchi flower honey',
    find: 'lichu litchi lychee ful modhu modu honey moudhu', lab: true,
    sizes: [g('২৫০ গ্রাম', 150, 0, { img: 'litchi-honey-250', h: 68, out: true }), g('৫০০ গ্রাম', 300, 0, { img: 'litchi-honey-500', h: 88, pick: true }), g('১ কেজি', 590, 600, { img: 'litchi-honey-1kg', h: 100 })],
    short: 'লিচু ফুলের মৌসুমে লিচু বাগান থেকে সংগ্রহ করা মধু।',
    source: 'লিচু বাগানের ফুল থেকে, ফুল ফোটার মৌসুমে সংগ্রহ।',
    taste: 'হালকা রঙের, ঘ্রাণে লিচুর আভাস, বেশি মিষ্টি।',
    use: HONEY_USE, keep: HONEY_KEEP, normal: HONEY_NORMAL, warn: HONEY_WARN,
    faq: [['শীতে মধু জমে গেলে কি ভেজাল?', 'না, শীতে খাঁটি মধুও জমতে পারে। কুসুম গরম পানিতে বয়াম রাখলে আবার তরল হয়।']],
  },
  {
    slug: 'mustard-honey', cat: 'honey', name: 'সরিষা ফুলের মধু', en: 'Mustard flower honey',
    find: 'shorisha sorisha sarisha shorsha ful modhu modu honey mustard', stock: false, lab: true,
    sizes: [g('২৫০ গ্রাম', 150, 0, { img: 'mustard-honey-250', h: 68, out: true }), g('১ কেজি', 590, 600, { img: 'mustard-honey-1kg', h: 100, out: true })],
    short: 'সরিষা ক্ষেতের ফুল থেকে, ফুলের মৌসুমে সংগ্রহ করা মধু।',
    source: 'সরিষা ক্ষেতের ফুল থেকে, ফুল ফোটার মৌসুমে সংগ্রহ।',
    taste: 'শীতে সহজেই জমে সাদাটে হয়ে যায়।',
    use: HONEY_USE, keep: HONEY_KEEP, warn: HONEY_WARN,
    normal: 'এই মধু সবচেয়ে সহজে জমে, এটা সরিষা ফুলের মধুর স্বভাব। জমে গেলে বয়ামটা কুসুম গরম পানিতে রাখুন, আবার তরল হবে।',
    faq: [['সরিষা ফুলের মধু জমে যায় কেন?', 'সরিষা ফুলের মধু স্বাভাবিকভাবেই তাড়াতাড়ি জমে। কুসুম গরম পানিতে বয়াম রাখলে আবার তরল হয়।']],
  },
  {
    slug: 'chak-honey', cat: 'honey', name: 'গ্রামীণ চাকের মধু', en: 'Village comb honey',
    find: 'gramin grameen chak chaker modhu modu honey comb mouchak', lab: true,
    sizes: [g('২৫০ গ্রাম', 295, 300, { img: 'chak-honey-250', h: 68 }), g('৫০০ গ্রাম', 600, 0, { img: 'chak-honey-500', h: 88, pick: true }), g('১ কেজি', 1190, 1200, { img: 'chak-honey-1kg', h: 100 })],
    short: 'গ্রামের প্রাকৃতিক পরিবেশে গড়ে ওঠা মৌচাক থেকে সংগ্রহ করা মধু।',
    source: 'গ্রামের প্রাকৃতিক মৌচাক থেকে সংগ্রহ।',
    taste: 'নানা মৌসুমের নানা ফুল থেকে, তাই ব্যাচভেদে স্বাদ, ঘ্রাণ ও রং একটু আলাদা।',
    use: HONEY_USE, keep: HONEY_KEEP, normal: HONEY_NORMAL, warn: HONEY_WARN,
    faq: [['গ্রামীণ চাকের মধু কোথা থেকে আসে?', 'গ্রামের প্রাকৃতিক পরিবেশে গড়ে ওঠা মৌচাক থেকে সংগ্রহ করা হয়।']],
  },
  {
    slug: 'kalojira-honey', cat: 'honey', name: 'কালোজিরা ফুলের মধু', en: 'Black cumin flower honey',
    find: 'kalojira kalijira kalo jira ful modhu modu honey black cumin nigella', lab: true,
    sizes: [g('২৫০ গ্রাম', 320, 325, { img: 'kalojira-honey-250', h: 68 }), g('৫০০ গ্রাম', 650, 0, { img: 'kalojira-honey-500', h: 88, pick: true }), g('১ কেজি', 1190, 1300, { img: 'kalojira-honey-1kg', h: 100 })],
    short: 'কালোজিরা ক্ষেতের ফুল থেকে সংগ্রহ করা গাঢ় রঙের মধু।',
    source: 'কালোজিরা ক্ষেতের ফুল থেকে, ফুল ফোটার মৌসুমে সংগ্রহ।',
    taste: 'গাঢ় রঙের, স্বাদে হালকা তেতো-ঝাঁঝালো।',
    use: HONEY_USE, keep: HONEY_KEEP, normal: HONEY_NORMAL, warn: HONEY_WARN,
    faq: [['কালোজিরা ফুলের মধু আর কালোজিরা তেল কি এক?', 'না। মধুটা কালোজিরা ফুল থেকে মৌমাছির সংগ্রহ করা মধু, আর তেলটা কালোজিরা থেকে তৈরি তেল। দুটোই NOORIYAH-এ পাওয়া যায়।']],
  },
  {
    slug: 'sundarban-honey', cat: 'honey', name: 'সুন্দরবনের মধু', en: 'Sundarban honey',
    find: 'sundorbon sundarban sundarbaner modhu modu honey bon khalisha', img: 'sundarban-honey', size: 88, lab: false,
    sizes: [g('৫০০ গ্রাম', 1050, 1250)],
    short: 'সুন্দরবনের ফুল থেকে সংগ্রহ করা মধু।',
    source: 'সুন্দরবনের ফুল থেকে সংগ্রহ।',
    use: HONEY_USE, keep: HONEY_KEEP, normal: HONEY_NORMAL, warn: HONEY_WARN,
    faq: [['সুন্দরবনের মধু কীভাবে খাব?', HONEY_USE]],
  },
  // ───── তেল
  {
    slug: 'mustard-oil', cat: 'oil', name: 'কাঠের ঘানির সরিষার তেল', en: 'Wooden ghani mustard oil',
    find: 'shorishar sorishar sarishar shorshar tel oil mustard ghani khati deshi', lab: true,
    sizes: [g('১ লিটার', 300, 320, { img: 'mustard-oil-1l', h: 76 }), g('২ লিটার', 560, 600, { img: 'mustard-oil-2l', h: 86 }), g('৫ লিটার', 1350, 1500, { img: 'mustard-oil-5l', h: 100, pick: true })],
    short: '১০০% দেশি সরিষা, কাঠের ঘানিতে ভাঙানো, শুধু প্রথম চাপের তেল।',
    source: '১০০% দেশি সরিষা, কাঠের ঘানিতে ভাঙানো, প্রথম চাপ।',
    use: 'রান্না, ভর্তা আর আচারে।', keep: 'মুখ বন্ধ করে ঠান্ডা, অন্ধকার জায়গায় রাখুন।',
    normal: 'নিচে তলানি পড়া বা একটু ঘোলাটে ভাব। তেলটা রিফাইন্ড নয়, তাই সরিষার অংশ থেকে যায়।',
    faq: [['প্রথম চাপের তেল মানে কী?', 'সরিষা কাঠের ঘানিতে প্রথমবার ভাঙিয়ে যে তেল বের হয়, সেটাই। NOORIYAH শুধু এই প্রথম চাপের তেল বিক্রি করে।'], ['কাঠের ঘানির তেল আর মেশিনের তেলের পার্থক্য কী?', 'কাঠের ঘানিতে সরিষা ধীরে, কম তাপে পেষা হয়, তাই তেলের ঝাঁঝ ও ঘ্রাণ বেশি থাকে। মেশিনে দ্রুত পেষার সময় তাপ বেশি তৈরি হয়।']],
  },
  {
    slug: 'kalojira-oil', cat: 'oil', name: 'কালোজিরা তেল', en: 'Black cumin oil',
    find: 'kalojira kalijira tel oil black seed nigella', img: 'kalojira-oil', size: 38, lab: false,
    sizes: [g('৫০ মিলি', 150), g('১০০ মিলি', 280, 300, { pick: true }), g('২৫০ মিলি', 625, 750), g('৫০০ মিলি', 1250, 1500), g('১ লিটার', 2490, 3000)],
    short: 'কালোজিরা থেকে প্রস্তুত তেল। খাবারে, মধুর সাথে, চুলে ও ত্বকে।',
    source: 'কালোজিরা থেকে প্রস্তুত।',
    use: 'খাবারের সাথে বা মধুর সাথে মিশিয়ে, অথবা চুল ও ত্বকে লাগিয়ে।', keep: 'মুখ বন্ধ করে রোদ থেকে দূরে রাখুন।',
    warn: 'অসুস্থ হলে বা গর্ভাবস্থায় ব্যবহারের আগে ডাক্তারের পরামর্শ নিন।',
    faq: [],
  },
  {
    slug: 'olive-oil', cat: 'oil', name: 'Al Jouf এক্সট্রা ভার্জিন অলিভ অয়েল', en: 'Al Jouf organic extra virgin olive oil',
    find: 'olive oil al jouf aljouf jaitun zaitun joytun tel extra virgin', lab: false,
    sizes: [g('২৫০ মিলি', 990, 1000, { img: 'olive-oil-250', h: 46 }), g('১ লিটার', 3190, 3250, { img: 'olive-oil-1l', h: 76 })],
    short: 'আমদানি করা Al Jouf ব্র্যান্ডের অর্গানিক এক্সট্রা ভার্জিন অলিভ অয়েল।',
    source: 'সৌদি আরবের আল-জাওফ অঞ্চলের অর্গানিক জলপাই, First Cold Pressed। আমদানি করা, আমাদের তৈরি নয়।',
    use: 'সালাদ আর হালকা রান্নায়।', keep: 'মুখ বন্ধ করে রোদ থেকে দূরে রাখুন।',
    faq: [],
  },
  // ───── গুড়
  {
    slug: 'jhola-gur', cat: 'gur', name: 'খেজুরের ঝোলা গুড়', en: 'Date palm molasses',
    find: 'khejur khejurer jhola jhula gur gurh date palm molasses nolen', img: 'jhola-gur', size: 82, lab: false,
    sizes: [g('১ কেজি', 450, 500), g('২ কেজি', 900, 1000), g('৩ কেজি', 1350, 1500)],
    short: 'খেজুর রস জ্বাল দিয়ে তৈরি পাতলা, ঢালা যায় এমন গুড়।',
    source: 'খেজুর গাছের রস। রস সংগ্রহ, জ্বাল আর প্যাকিং আমাদের নিজেদের তত্ত্বাবধানে।',
    use: 'রুটি, পিঠা, পায়েস আর দুধে।', keep: 'মুখ বন্ধ করে ঠান্ডা, শুকনো জায়গায় রাখুন। শুকনো চামচ ব্যবহার করুন।',
    normal: 'রং, ঘনত্ব আর স্বাদে পার্থক্য। রসের মান, আবহাওয়া আর জ্বালের উপর এটা বদলায়।',
    faq: [['গুড় কি সব সময় পাওয়া যায়?', 'না, খেজুরের গুড় শীতের পণ্য আর সীমিত পরিমাণে তৈরি হয়। Pre-order হলে সম্ভাব্য ডেলিভারির তারিখ অর্ডারের সময় জানিয়ে দেব।']],
  },
  {
    slug: 'danadar-gur', cat: 'gur', name: 'খেজুরের দানাদার গুড়', en: 'Granulated date palm jaggery',
    find: 'khejur khejurer danadar dana gur gurh date palm jaggery granulated', img: 'danadar-gur', size: 82, lab: false,
    sizes: [g('১ কেজি', 450, 500), g('২ কেজি', 900, 1000), g('৩ কেজি', 1350, 1500)],
    short: 'খেজুর রস আরও ঘন করে জ্বাল দেওয়া, দানা বাঁধা গুড়।',
    source: 'খেজুর গাছের রস। রস সংগ্রহ, জ্বাল আর প্যাকিং আমাদের নিজেদের তত্ত্বাবধানে।',
    use: 'পিঠা, পায়েস, মুড়ি আর চায়ে।', keep: 'মুখ বন্ধ করে ঠান্ডা, শুকনো জায়গায় রাখুন। শুকনো চামচ ব্যবহার করুন।',
    normal: 'রং আর নরম বা শক্ত ভাবে পার্থক্য। রসের মান, আবহাওয়া আর জ্বালের উপর এটা বদলায়।',
    faq: [['গুড় কি সব সময় পাওয়া যায়?', 'না, খেজুরের গুড় শীতের পণ্য আর সীমিত পরিমাণে তৈরি হয়। Pre-order হলে সম্ভাব্য ডেলিভারির তারিখ অর্ডারের সময় জানিয়ে দেব।']],
  },
  // ───── মসলা
  {
    slug: 'turmeric', cat: 'spice', name: 'হলুদ গুঁড়া', en: 'Turmeric powder',
    find: 'holud halud gura guro powder turmeric moshla masala', img: 'turmeric', size: 88, lab: false,
    sizes: [g('২৫০ গ্রাম', 130, 150), g('৫০০ গ্রাম', 250, 300)],
    short: 'বাছাই করা হলুদ কিনে নিজেরা পরিষ্কার করে গুঁড়া ও প্যাক করা।',
    source: 'বাছাই করা হলুদ কিনে আমরা নিজেরা পরিষ্কার, গুঁড়া আর প্যাক করি।',
    use: 'তরকারি, ডাল আর মাছ-মাংস রান্নায়।', keep: SPICE_KEEP, normal: COLOUR_NORMAL, faq: [],
  },
  {
    slug: 'chilli', cat: 'spice', name: 'বোটা ছাড়ানো মরিচের গুঁড়া', en: 'Stemless chilli powder',
    find: 'morich marich lal gura guro powder chili chilli red moshla masala bota', img: 'chilli', size: 88, lab: false,
    sizes: [g('২৫০ গ্রাম', 200, 225), g('৫০০ গ্রাম', 395, 450)],
    short: 'আগে বোটা ছাড়ানো, তারপর গুঁড়া করা শুকনো মরিচ।',
    source: 'শুকনো মরিচের বোটা ফেলে দিয়ে তারপর গুঁড়া করা।',
    use: 'তরকারি, ভর্তা আর মাংস রান্নায়।', keep: SPICE_KEEP, normal: COLOUR_NORMAL,
    faq: [['বোটা ছাড়ানো মরিচের গুঁড়া মানে কী?', 'শুকনো মরিচের বোটা ফেলে দিয়ে তারপর গুঁড়া করা হয়।']],
  },
  {
    slug: 'cumin', cat: 'spice', name: 'জিরা গুঁড়া', en: 'Cumin powder',
    find: 'jira jeera gura guro powder cumin moshla masala', img: 'cumin', size: 88, lab: false,
    sizes: [g('২৫০ গ্রাম', 395, 450), g('৫০০ গ্রাম', 780, 900)],
    short: 'তরকারি, ডাল, মাংস আর ভর্তার জিরা গুঁড়া।',
    use: 'তরকারি, ডাল, মাংস আর ভর্তায়।', keep: SPICE_KEEP, normal: COLOUR_NORMAL, faq: [],
  },
  {
    slug: 'coriander', cat: 'spice', name: 'ধনিয়া গুঁড়া', en: 'Coriander powder',
    find: 'dhonia dhoniya dhania gura guro powder coriander moshla masala', img: 'coriander', size: 88, lab: false,
    sizes: [g('২৫০ গ্রাম', 120, 130), g('৫০০ গ্রাম', 240, 260)],
    short: 'তরকারি, ডাল আর মাংস রান্নার ধনিয়া গুঁড়া।',
    use: 'তরকারি, ডাল আর মাংস রান্নায়।', keep: SPICE_KEEP, normal: COLOUR_NORMAL, faq: [],
  },
  {
    slug: 'masala-combo', cat: 'spice', name: 'নুরিয়াহ মসলা কম্বো', en: 'Spice combo (small)',
    find: 'moshla masala mosla combo set package spice', img: 'masala-combo', size: 50, lab: false,
    sizes: [g('ছোট কম্বো', 820, 955)],
    short: 'হলুদ, ধনিয়া, মরিচ আর জিরা গুঁড়া, আলাদা না কিনে একসাথে।',
    source: 'NOORIYAH-এর গুঁড়া মসলা দিয়ে সাজানো।',
    use: 'রোজকার রান্নায়।', keep: 'প্রতিটা প্যাকেট মুখ বন্ধ করে শুকনো জায়গায় রাখুন।', faq: [],
  },
  // ───── বাদাম ও বীজ
  {
    slug: 'cashew', cat: 'nuts', name: 'কাজুবাদাম', en: 'Cashew nuts',
    find: 'kaju kajubadam badam cashew nut', img: 'cashew', size: 76, lab: false,
    sizes: [g('১০০ গ্রাম', 180), g('২৫০ গ্রাম', 425, 0, { pick: true }), g('৫০০ গ্রাম', 850), g('১ কেজি', 1690)],
    short: 'নাস্তা, পোলাও, কোরমা আর মিষ্টির কাজুবাদাম।',
    use: 'সরাসরি নাস্তায়, বা পোলাও, কোরমা আর মিষ্টিতে।', keep: DRY_KEEP, normal: COLOUR_NORMAL, faq: [],
  },
  {
    slug: 'almond', cat: 'nuts', name: 'কাঠবাদাম', en: 'Almonds',
    find: 'kath kathbadam kat badam almond nut', img: 'almond', size: 76, lab: false,
    sizes: [g('১০০ গ্রাম', 170), g('২৫০ গ্রাম', 400, 425, { pick: true }), g('৫০০ গ্রাম', 800, 850), g('১ কেজি', 1590, 1700)],
    short: 'নাস্তা, পায়েস, হালুয়া আর মিষ্টির কাঠবাদাম।',
    use: 'সরাসরি বা ভিজিয়ে, অথবা পায়েস, হালুয়া আর মিষ্টিতে।', keep: DRY_KEEP, normal: COLOUR_NORMAL, faq: [],
  },
  {
    slug: 'walnut', cat: 'nuts', name: 'আখরোট', en: 'Walnuts',
    find: 'akhrot akrot walnut badam nut', img: 'walnut', size: 74, lab: false,
    sizes: [g('১০০ গ্রাম', 150), g('২৫০ গ্রাম', 350, 375, { pick: true }), g('৫০০ গ্রাম', 695, 750), g('১ কেজি', 1390, 1500)],
    short: 'নাস্তা, সালাদ, কেক আর মিষ্টির আখরোট।',
    use: 'সরাসরি নাস্তায়, সালাদে বা কেক আর মিষ্টিতে।', keep: DRY_KEEP, normal: COLOUR_NORMAL, faq: [],
  },
  {
    slug: 'golden-raisin', cat: 'nuts', name: 'গোল্ডেন কিসমিস', en: 'Golden raisins',
    find: 'golden kismis kishmish raisin', img: 'golden-raisin', size: 82, lab: false, sizes: [g('১০০ গ্রাম', 110), g('২৫০ গ্রাম', 260, 0, { pick: true }), g('৫০০ গ্রাম', 510, 550), g('১ কেজি', 990, 1100)],
    short: 'নাস্তা, পোলাও, সেমাই আর পায়েসের কিসমিস।',
    use: 'সরাসরি, বা পোলাও, সেমাই, পায়েস আর কেকে।', keep: DRY_KEEP, faq: [],
  },
  {
    slug: 'black-raisin', cat: 'nuts', name: 'কালো কিসমিস', en: 'Black raisins', stock: false,
    find: 'kalo black kismis kishmish raisin', img: 'black-raisin', size: 96, lab: false, sizes: [g('১০০ গ্রাম', 100), g('২৫০ গ্রাম', 250, 0, { pick: true }), g('৫০০ গ্রাম', 460, 500), g('১ কেজি', 890, 1000)],
    short: 'সরাসরি বা ভিজিয়ে খাওয়ার কালো কিসমিস।',
    use: 'সরাসরি বা ভিজিয়ে, অথবা মিষ্টি আর কেকে।', keep: DRY_KEEP, faq: [],
  },
  {
    slug: 'sesame', cat: 'nuts', name: 'সাদা তিল', en: 'White sesame',
    find: 'sada til teel sesame', img: 'sesame', size: 78, lab: false, sizes: [g('১০০ গ্রাম', 50), g('২৫০ গ্রাম', 100, 125, { pick: true }), g('৫০০ গ্রাম', 195, 250), g('১ কেজি', 390, 500)],
    short: 'পিঠা, নাড়ু, ভর্তা আর বেকিংয়ের সাদা তিল।',
    use: 'পিঠা, তিলের নাড়ু, ভর্তা আর বেকিংয়ে। হালকা ভেজে নিলে ঘ্রাণ বাড়ে।', keep: DRY_KEEP, faq: [],
  },
  {
    slug: 'sunflower-seed', cat: 'nuts', name: 'সূর্যমুখী বীজ', en: 'Sunflower seeds',
    find: 'surjomukhi surjamukhi bij beej sunflower seed', img: 'sunflower-seed', size: 82, lab: false, sizes: [g('১০০ গ্রাম', 50), g('২৫০ গ্রাম', 100, 125, { pick: true }), g('৫০০ গ্রাম', 200, 250), g('১ কেজি', 390, 500)],
    short: 'নাস্তা, সালাদ, দই আর ওটসের জন্য।',
    use: 'সরাসরি নাস্তায়, সালাদে, দই বা ওটসে মিশিয়ে।', keep: DRY_KEEP, faq: [],
  },
  {
    slug: 'pumpkin-seed', cat: 'nuts', name: 'মিষ্টি কুমড়ার বীজ', en: 'Pumpkin seeds',
    find: 'pumpkin seed pamkin mishti kumra bij beej', img: 'pumpkin-seed', size: 84, lab: false, sizes: [g('১০০ গ্রাম', 110), g('২৫০ গ্রাম', 275, 0, { pick: true }), g('৫০০ গ্রাম', 550), g('১ কেজি', 1090, 1100)],
    short: 'নাস্তা, সালাদ, দই আর স্মুদির পামকিন সিড।',
    use: 'সরাসরি নাস্তায়, বা সালাদ, দই আর স্মুদিতে মিশিয়ে।', keep: DRY_KEEP, faq: [],
  },
  {
    slug: 'tin', cat: 'nuts', name: 'ত্বীন ফল', en: 'Dried figs',
    find: 'tin teen twin fol dumur fig anjeer', img: 'tin', size: 86, lab: false, sizes: [g('৫০০ গ্রাম', 1050, 1100)],
    short: 'শুকনো ডুমুর। সরাসরি বা ভিজিয়ে খাওয়ার জন্য।',
    use: 'সরাসরি বা ভিজিয়ে, দই আর ওটসেও দেওয়া যায়।', keep: DRY_KEEP,
    faq: [['ত্বীন ফল আর ডুমুর কি একই?', 'হ্যাঁ, ত্বীন ফল হলো শুকনো ডুমুর।']],
  },
  // ───── খেজুর
  {
    slug: 'ajwa', cat: 'dates', name: 'আজওয়া খেজুর', en: 'Ajwa dates',
    find: 'ajwa ajoa azwa khejur khajur dates', img: 'ajwa', size: 80, lab: false, sizes: [g('৫০০ গ্রাম', 690, 750), g('১ কেজি', 1290, 1500), g('২ কেজি', 2500, 3000)],
    short: 'নাস্তা, ইফতার আর মেহমানদারির আজওয়া খেজুর।',
    use: 'নাস্তায়, ইফতারে বা অতিথি আপ্যায়নে।', keep: DATE_KEEP, faq: [],
  },
  {
    slug: 'sukkari', cat: 'dates', name: 'সুক্কারি মুফাত্তাল খেজুর', en: 'Sukkari Mufattal dates',
    find: 'sukkari sukari mufattal khejur khajur dates', img: 'sukkari', size: 72, lab: false, sizes: [g('৫০০ গ্রাম', 500, 600), g('১ কেজি', 950, 1200), g('২ কেজি', 1900, 2400)],
    short: 'নাস্তা, ইফতার আর মেহমানদারির সুক্কারি খেজুর।',
    use: 'নাস্তায়, ইফতারে বা অতিথি আপ্যায়নে।', keep: DATE_KEEP, faq: [],
  },
  // ───── সুপার ফুড
  {
    slug: 'beetroot-powder', cat: 'super', name: 'বিটরুট পাউডার', en: 'Beetroot powder',
    find: 'bitrut beetroot beet powder gura', img: 'beetroot-powder', size: 58, lab: false, sizes: [g('১০০ গ্রাম', 100), g('২৫০ গ্রাম', 230, 0, { pick: true }), g('৫০০ গ্রাম', 450, 500), g('১ কেজি', 890, 1000)],
    short: 'শুকনো বিটরুটের গুঁড়া, শরবত আর স্মুদিতে মেশানোর জন্য।',
    use: 'পানি, দুধ, শরবত বা স্মুদিতে মিশিয়ে।', keep: SPICE_KEEP, faq: [],
  },
  {
    slug: 'chia', cat: 'super', name: 'চিয়া সিড', en: 'Chia seeds',
    find: 'chia chiya seed sid', img: 'chia', size: 88, stock: false, lab: false, sizes: [g('২৫০ গ্রাম', 150, 170), g('৫০০ গ্রাম', 320), g('১ কেজি', 600)],
    short: 'শরবত, দই আর পুডিংয়ের চিয়া সিড।',
    use: 'পানিতে কিছুক্ষণ ভিজিয়ে শরবত, দই, স্মুদি বা পুডিংয়ে।', keep: SPICE_KEEP, faq: [],
  },
  {
    slug: 'kalojira', cat: 'super', name: 'কালোজিরা', en: 'Black cumin seeds',
    find: 'kalojira kalijira kalo jira black cumin nigella seed', img: 'kalojira', size: 50, lab: false, sizes: [g('১০০ গ্রাম', 60, 100)],
    short: 'ভর্তা, ডাল, তরকারি আর রুটি-পরোটার কালোজিরা।',
    use: 'ভর্তা, ডাল, তরকারি আর রুটি-পরোটায়, মধুর সাথেও।', keep: SPICE_KEEP, faq: [],
  },
  {
    slug: 'chickpea', cat: 'super', name: 'কাবুলি ছোলা', en: 'Kabuli chickpeas',
    find: 'kabuli chola sola chhola chickpea', img: 'chickpea', size: 84, lab: false, sizes: [g('৫০০ গ্রাম', 150), g('১ কেজি', 300), g('২ কেজি', 580)],
    short: 'তরকারি, চটপটি, হুমুস আর সালাদের কাবুলি ছোলা।',
    use: 'রাতভর ভিজিয়ে সিদ্ধ করে তরকারি, চটপটি, হুমুস বা সালাদে।', keep: SPICE_KEEP, faq: [],
  },
];

// nooriyah.com.bd-এর "Customer Reviews" থেকে, হুবহু (শুধু ইমোজি বাদ)। product থাকলে কার্ডে সেই পণ্যের ছবি আর লিংক আসে।
export const reviews = [
  { who: 'Faysal Hossen', what: 'Facebook রিভিউ, ১ অক্টোবর ২০২৬', text: 'নুরিয়াহ থেকে এ পর্যন্ত আমি প্রায় ৫০০০ টাকার পণ্য কিনেছি। ভবিষ্যতে আরো কিনবো ইনশাআল্লাহ। কারণ নুরিয়াহ থেকে এখনো পর্যন্ত আমি কোন ভেজাল পণ্য পাইনি।' },
  { who: 'Nayem Ameen', product: 'pumpkin-seed', what: 'Facebook রিভিউ, ২৮ সেপ্টেম্বর ২০২৬, পামকিন সিড', text: 'আলহামদুলিল্লাহ! আপনাদের কুমড়ার বীজটাও অসাধারণ ছিলো। প্রায় শেষ হয়ে গেলো কখন বুঝতেই পারলাম না। আপনাদের জন্য শুভকামনা।' },
  { who: 'যাচাইকৃত ক্রেতা', product: 'mustard-oil', what: 'সরিষার তেল, নাম প্রকাশ করা হয়নি', text: 'ভাই, মাশাল্লাহ। তেল যেরকম বলেছেন সেরকমই। আমি খুবই খুশি আপনাদের উপর।' },
  { who: 'Md Abdur Rahman Rana', product: 'mustard-oil', what: 'Facebook রিভিউ, ১৬ নভেম্বর ২০২৬', text: 'আলহামদুলিল্লাহ, হাতে পেয়ে সত্যিই মনটা ভালো হয়ে গেল! এত সুন্দর ও যত্নসহকারে প্যাকেজিং, পণ্যের মানও বেশ ভালো লেগেছে। অনলাইন অর্ডারে এমন আন্তরিকতা ও সুন্দর সার্ভিস পেলে বারবার অর্ডার করতে ইচ্ছে করে। ইনশাআল্লাহ আবারও অর্ডার করব। Highly recommended!' },
  { who: 'যাচাইকৃত ক্রেতা', what: 'নাম প্রকাশ করা হয়নি', text: 'আলহামদুলিল্লাহ ভাইয়া! পার্সেল রিসিভ করেছি এবং টেস্ট করেছি। যথেষ্ট ভালো ছিলো। এর আগেও অনেক জায়গা থেকে নিয়েছি কিন্তু আপনারটাই বেস্ট মনে হয়েছে!' },
  { who: 'Ratul Hossain', what: 'Facebook রিভিউ, ১৩ নভেম্বর ২০২৬', text: 'আল-হামদুলিল্লাহ। পণ্যের মান খুবই ভালো।' },
  { who: 'যাচাইকৃত ক্রেতা', what: 'প্যাকেট ও ডেলিভারি নিয়ে, নাম প্রকাশ করা হয়নি', text: 'Bhaiya thank you. Shob thik ache. Packet ta shundor korsen. Delivery man tar behaviour ta bhalo chilo. Allah apnar business e r o borkot daan koruk. Ameen' },
  { who: 'যাচাইকৃত ক্রেতা', product: 'chia', what: 'চিয়া ও পামকিন সিড, নাম প্রকাশ করা হয়নি', text: 'চিয়া সীড এবং পামকিন সীড দুইটাই মাশাল্লাহ খুব ফ্রেশ ধন্যবাদ।' },
];

// হোমের "বেশি বিক্রি হচ্ছে": nooriyah.com.bd-এর Top Selling Products, একই সাইজে; পরের চারটা দোকানের বিক্রির ক্রম (popularity) থেকে।
export const best = [['ajwa', '৫০০ গ্রাম'], ['mustard-oil', '৫ লিটার'], ['chak-honey', '১ কেজি'], ['sundarban-honey', '৫০০ গ্রাম'], ['litchi-honey', '৫০০ গ্রাম'], ['chickpea'], ['almond'], ['kalojira', '১০০ গ্রাম']];

export const promise = [
  ['বোতল বা জার ভাঙা, লিক', 'ডেলিভারির সময়ই, সর্বোচ্চ ২৪ ঘণ্টা', 'নতুন পণ্য অথবা পুরো টাকা'],
  ['ভুল পণ্য এসেছে', '৭২ ঘণ্টার মধ্যে', 'সঠিক পণ্য অথবা পুরো টাকা'],
  ['ওজন বা পরিমাণে কম', '৭২ ঘণ্টার মধ্যে', 'ঘাটতি পূরণ অথবা আনুপাতিক টাকা'],
  ['ভেজাল, নষ্ট, বা ভিডিওর সাথে মিলছে না', '১০ দিনের মধ্যে, উপযুক্ত কারণসহ', 'পণ্য বদল অথবা পুরো টাকা'],
];

export const normal = [
  ['মধু জমে গেছে', 'শীতে মধুর গ্লুকোজ দানা বাঁধে, সরিষা ফুলের মধুতে সবচেয়ে বেশি।', 'বয়ামটা কুসুম গরম পানিতে রাখুন, আবার তরল হবে।'],
  ['মধুর উপরে সাদা ফেনা', 'পরাগরেণু আর বাতাস উপরে উঠে আসে।', 'নেড়ে নিয়ে খেতে পারেন।'],
  ['তেলের নিচে তলানি', 'ঘানির তেল রিফাইন্ড নয়, সরিষার অংশ থেকে যায়।', 'কিছুক্ষণ স্থির রেখে উপরের তেল ঢেলে নিন।'],
  ['গুড় আগেরবারের মতো শক্ত নয়', 'রসের মান, আবহাওয়া আর জ্বালের উপর রং ও নরম ভাব বদলায়।', 'ঠান্ডা, শুকনো জায়গায় মুখ বন্ধ করে রাখুন।'],
  ['এবারের রংটা আলাদা', 'ফুল, এলাকা আর ঋতু বদলালে মধু ও মসলার রংও বদলায়।', 'সন্দেহ হলে ছবি তুলে WhatsApp-এ পাঠান।'],
];
