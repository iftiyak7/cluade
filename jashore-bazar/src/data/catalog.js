// Everything people can sell. Each category has subcategories; each subcategory names its own fields.
// Labels are [bangla, english]. A field with `filter` appears in search filters, `card` on listing cards.

const sel = (id, bn, en, options, extra = {}) => ({ id, type: 'select', label: [bn, en], options: options.map((o) => (Array.isArray(o) ? { v: o[0], label: [o[1], o[2]] } : { v: o, label: [o, o] })), ...extra });
const num = (id, bn, en, unit, extra = {}) => ({ id, type: 'number', label: [bn, en], unit, min: 0, max: 1e9, ...extra });
const text = (id, bn, en, extra = {}) => ({ id, type: 'text', label: [bn, en], maxlength: 80, ...extra });
const count = (max) => Array.from({ length: max }, (_, i) => String(i + 1));

const SFT = ['স্কয়ার ফুট', 'sq ft'];
const beds = sel('beds', 'বেডরুম', 'Bedrooms', count(8), { filter: true, card: ['বেড', 'bed'], icon: 'bed' });
const baths = sel('baths', 'বাথরুম', 'Bathrooms', count(6), { card: ['বাথ', 'bath'], icon: 'shower' });
const sqft = num('size', 'আয়তন', 'Size', SFT, { filter: true, card: true, icon: 'ruler', max: 1e6 });
const land = num('land', 'জমির পরিমাণ', 'Land area', ['শতক', 'decimal'], { filter: true, card: true, icon: 'ruler', max: 1e5, step: 'any' });
const year = num('year', 'মডেল সাল', 'Model year', null, { filter: true, card: true, icon: 'calendar-blank', min: 1950, max: 2030, plain: true });
const km = num('km', 'কত কিমি চলেছে', 'Kilometres run', ['কিমি', 'km'], { card: true, icon: 'gauge', max: 2e6 });
const papers = sel('papers', 'কাগজপত্র', 'Papers', [['ok', 'আপ-টু-ডেট', 'Up to date'], ['due', 'বকেয়া আছে', 'Dues pending'], ['onetest', 'অন টেস্ট', 'On test'], ['none', 'কাগজ নেই', 'No papers']], { filter: true });
const brand = (list) => text('brand', 'ব্র্যান্ড', 'Brand', { suggest: list, filter: true });
const model = text('model', 'মডেল', 'Model');
const warranty = sel('warranty', 'ওয়ারেন্টি', 'Warranty', [['yes', 'আছে', 'Yes'], ['no', 'নেই', 'No']], { filter: true });
const breed = text('breed', 'জাত', 'Breed');
const weight = num('weight', 'আনুমানিক ওজন', 'Approx. weight', ['কেজি', 'kg'], { card: true, max: 5000, step: 'any' });
const age = text('age', 'বয়স', 'Age', { maxlength: 30 });
const qty = text('qty', 'কতটুকু আছে', 'Quantity available', { maxlength: 40 });

const sub = (id, bn, en, fields = [], o = {}) => ({ id, name: [bn, en], fields, kinds: o.kinds ?? ['sell', 'want'], units: o.units ?? ['total', 'piece'], condition: o.condition ?? true, words: o.words ?? '', icon: o.icon });
const plain = { condition: false };

export const CATEGORIES = [
  { id: 'property', icon: 'buildings', name: ['ফ্ল্যাট ও জমি', 'Property'], words: 'property real estate প্রপার্টি সম্পত্তি রিয়েল এস্টেট', subs: [
    sub('flat', 'ফ্ল্যাট', 'Flats', [beds, baths, sqft, text('floor', 'কত তলায়', 'Floor', { maxlength: 20 }), sel('furnish', 'আসবাব', 'Furnishing', [['full', 'সম্পূর্ণ সাজানো', 'Furnished'], ['semi', 'আংশিক', 'Semi-furnished'], ['no', 'ছাড়া', 'Unfurnished']]), sel('lift', 'লিফট', 'Lift', [['yes', 'আছে', 'Yes'], ['no', 'নেই', 'No']])], { ...plain, kinds: ['rent', 'sell', 'want'], units: ['total', 'sqft'], words: 'flat apartment basa basha বাসা এপার্টমেন্ট অ্যাপার্টমেন্ট ভাড়া to-let tolet টু-লেট' }),
    sub('house', 'বাড়ি', 'Houses', [beds, baths, land, sel('floors', 'তলা', 'Storeys', count(10))], { ...plain, kinds: ['sell', 'rent', 'want'], units: ['total'], words: 'house home bari building ঘর বিল্ডিং' }),
    sub('land', 'জমি ও প্লট', 'Land and plots', [land, sel('use', 'জমির ধরন', 'Land type', [['home', 'আবাসিক', 'Residential'], ['farm', 'কৃষি', 'Agricultural'], ['shop', 'বাণিজ্যিক', 'Commercial'], ['pond', 'পুকুর বা ঘের', 'Pond or gher']], { filter: true }), num('road', 'সামনের রাস্তা', 'Road width', ['ফুট', 'ft'], { max: 500 })], { ...plain, kinds: ['sell', 'rent', 'want'], units: ['total', 'shotok', 'katha', 'bigha'], words: 'land plot jomi jami লিজ lease ঘের পুকুর' }),
    sub('mess', 'মেস ও হোস্টেল সিট', 'Mess and hostel seats', [sel('for', 'কার জন্য', 'For', [['m', 'ছেলেদের', 'Men'], ['f', 'মেয়েদের', 'Women'], ['any', 'সবার', 'Anyone']], { filter: true, card: true }), sel('seat', 'রুমের ধরন', 'Room type', [['single', 'সিঙ্গেল', 'Single'], ['double', 'ডাবল', 'Double'], ['share', 'কয়েকজন মিলে', 'Shared']], { filter: true, card: true }), sel('meal', 'খাবার', 'Meals', [['yes', 'সহ', 'Included'], ['no', 'ছাড়া', 'Not included']])], { ...plain, kinds: ['rent', 'want'], words: 'mess hostel seat sublet সাবলেট সিট' }),
    sub('shop', 'দোকান, অফিস ও গোডাউন', 'Shops, offices, godowns', [sqft, text('floor', 'কত তলায়', 'Floor', { maxlength: 20 })], { ...plain, kinds: ['rent', 'sell', 'want'], units: ['total', 'sqft'], words: 'shop office godown warehouse dokan পজিশন' }),
  ] },
  { id: 'vehicles', icon: 'motorcycle', name: ['বাইক ও গাড়ি', 'Bikes and cars'], words: 'vehicle gari যানবাহন', subs: [
    sub('motorbike', 'মোটরসাইকেল', 'Motorbikes', [brand(['Yamaha', 'Suzuki', 'Honda', 'Bajaj', 'TVS', 'Hero', 'Royal Enfield', 'KTM', 'Runner', 'Lifan', 'Walton', 'CFMoto', 'GPX']), model, year, km, num('cc', 'ইঞ্জিন', 'Engine', ['সিসি', 'cc'], { filter: true, max: 2500, plain: true }), papers], { units: ['total'], words: 'bike motorcycle motor cycle বাইক মোটর সাইকেল হোন্ডা' }),
    sub('scooter', 'স্কুটার ও ই-বাইক', 'Scooters and e-bikes', [brand(['Vespa', 'Honda', 'TVS', 'Yadea', 'Akij', 'Green Tiger', 'Suzuki']), model, year, km, papers], { units: ['total'], words: 'scooter scooty e-bike electric bike ইলেকট্রিক বাইক স্কুটি' }),
    sub('car', 'প্রাইভেট কার ও মাইক্রো', 'Cars and micros', [brand(['Toyota', 'Honda', 'Nissan', 'Mitsubishi', 'Suzuki', 'Hyundai', 'Mazda', 'Kia', 'BYD', 'Haval']), model, year, km, sel('fuel', 'জ্বালানি', 'Fuel', [['octane', 'অকটেন', 'Octane'], ['cng', 'সিএনজি', 'CNG'], ['lpg', 'এলপিজি', 'LPG'], ['diesel', 'ডিজেল', 'Diesel'], ['hybrid', 'হাইব্রিড', 'Hybrid'], ['ev', 'ইলেকট্রিক', 'Electric']], { filter: true, card: true }), sel('gear', 'গিয়ার', 'Transmission', [['auto', 'অটো', 'Automatic'], ['manual', 'ম্যানুয়াল', 'Manual']], { filter: true }), papers], { kinds: ['sell', 'rent', 'want'], units: ['total'], words: 'car private gari microbus micro noah hiace গাড়ি মাইক্রোবাস' }),
    sub('easybike', 'ইজিবাইক, ভ্যান ও রিকশা', 'Easy bikes, vans, rickshaws', [year, text('battery', 'ব্যাটারির অবস্থা', 'Battery condition')], { kinds: ['sell', 'rent', 'want'], units: ['total'], words: 'easy bike auto rickshaw van অটো অটোরিকশা মাহেন্দ্র সিএনজি নসিমন' }),
    sub('truck', 'ট্রাক, পিকআপ ও ট্রাক্টর', 'Trucks, pickups, tractors', [brand(['Tata', 'Ashok Leyland', 'Mahindra', 'Eicher', 'Isuzu', 'Sonalika', 'Mitsubishi']), model, year, papers], { kinds: ['sell', 'rent', 'want'], units: ['total'], words: 'truck pickup tractor bus বাস কভার্ড ভ্যান' }),
    sub('bicycle', 'সাইকেল', 'Bicycles', [brand(['Phoenix', 'Hero', 'Duranta', 'Veloce', 'Core', 'Raleigh']), text('size', 'সাইজ', 'Size', { maxlength: 20 })], { units: ['total'], words: 'bicycle cycle baisaikel বাইসাইকেল' }),
    sub('parts', 'পার্টস ও হেলমেট', 'Parts and helmets', [], { words: 'parts helmet tyre tire battery টায়ার হেলমেট' }),
  ] },
  { id: 'mobiles', icon: 'device-mobile', name: ['মোবাইল', 'Mobiles'], words: 'mobile phone মোবাইল', subs: [
    sub('phone', 'মোবাইল ফোন', 'Mobile phones', [brand(['Samsung', 'Apple', 'Xiaomi', 'Realme', 'Vivo', 'Oppo', 'Infinix', 'Tecno', 'OnePlus', 'Google', 'Motorola', 'Honor', 'Nokia', 'Symphony', 'Walton', 'itel']), model, sel('ram', 'র‍্যাম', 'RAM', ['2', '3', '4', '6', '8', '12', '16'].map((v) => [v, `${v} জিবি`, `${v} GB`]), { filter: true, card: ['র‍্যাম', 'RAM'] }), sel('storage', 'স্টোরেজ', 'Storage', ['16', '32', '64', '128', '256', '512', '1024'].map((v) => [v, v === '1024' ? '১ টিবি' : `${v} জিবি`, v === '1024' ? '1 TB' : `${v} GB`]), { filter: true, card: true }), sel('box', 'বক্স ও চার্জার', 'Box and charger', [['both', 'দুটোই আছে', 'Both'], ['box', 'শুধু বক্স', 'Box only'], ['charger', 'শুধু চার্জার', 'Charger only'], ['none', 'নেই', 'None']]), warranty], { units: ['total'], words: 'phone smartphone android iphone mobile মোবাইল ফোন স্মার্টফোন আইফোন' }),
    sub('tablet', 'ট্যাব ও স্মার্টওয়াচ', 'Tablets and smartwatches', [brand(['Samsung', 'Apple', 'Xiaomi', 'Amazfit', 'Lenovo']), model, warranty], { words: 'tab tablet ipad smart watch ট্যাবলেট স্মার্ট ওয়াচ' }),
    sub('phone-acc', 'চার্জার, হেডফোন ও কভার', 'Phone accessories', [], { words: 'charger earphone headphone airpods power bank cover accessories পাওয়ার ব্যাংক এয়ারবাড' }),
    sub('sim', 'সিম ও নম্বর', 'SIM and numbers', [], { condition: false, words: 'sim vip number সিম' }),
  ] },
  { id: 'electronics', icon: 'laptop', name: ['ইলেকট্রনিক্স', 'Electronics'], words: 'electronics electric ইলেকট্রিক', subs: [
    sub('laptop', 'ল্যাপটপ', 'Laptops', [brand(['HP', 'Dell', 'Lenovo', 'Asus', 'Acer', 'Apple', 'MSI', 'Walton']), model, text('cpu', 'প্রসেসর', 'Processor'), sel('ram', 'র‍্যাম', 'RAM', ['4', '8', '16', '32', '64'].map((v) => [v, `${v} জিবি`, `${v} GB`]), { filter: true, card: ['র‍্যাম', 'RAM'] }), text('disk', 'স্টোরেজ', 'Storage', { maxlength: 40 }), warranty], { words: 'laptop notebook macbook computer কম্পিউটার' }),
    sub('desktop', 'কম্পিউটার ও যন্ত্রাংশ', 'Computers and parts', [text('cpu', 'প্রসেসর', 'Processor'), warranty], { words: 'computer desktop pc monitor printer router কম্পিউটার মনিটর প্রিন্টার রাউটার' }),
    sub('tv', 'টিভি', 'TVs', [brand(['Sony', 'Samsung', 'LG', 'Walton', 'Vision', 'Singer', 'Xiaomi']), num('inch', 'সাইজ', 'Size', ['ইঞ্চি', 'inch'], { filter: true, card: true, max: 150 }), warranty], { words: 'tv television smart led টেলিভিশন' }),
    sub('fridge', 'ফ্রিজ', 'Fridges', [brand(['Walton', 'Singer', 'Samsung', 'LG', 'Vision', 'Sharp', 'Marcel']), num('litre', 'ধারণক্ষমতা', 'Capacity', ['লিটার', 'litres'], { card: true, max: 2000 }), warranty], { words: 'fridge refrigerator freezer ফ্রিজার রেফ্রিজারেটর' }),
    sub('ac', 'এসি ও ফ্যান', 'ACs and fans', [brand(['Gree', 'General', 'Walton', 'Midea', 'Singer']), sel('ton', 'টন', 'Tonnage', ['1', '1.5', '2', '3'], { card: ['টন', 'ton'] }), warranty], { words: 'ac air conditioner fan cooler এয়ার কন্ডিশনার কুলার' }),
    sub('camera', 'ক্যামেরা', 'Cameras', [brand(['Canon', 'Nikon', 'Sony', 'Fujifilm', 'GoPro', 'DJI']), model, warranty], { kinds: ['sell', 'rent', 'want'], words: 'camera dslr lens cctv drone সিসিটিভি লেন্স' }),
    sub('ips', 'আইপিএস, সোলার ও জেনারেটর', 'IPS, solar, generators', [warranty], { kinds: ['sell', 'rent', 'want'], words: 'ips ups solar generator battery সৌর ব্যাটারি' }),
    sub('appliance', 'ঘরের যন্ত্রপাতি ও সাউন্ড', 'Appliances and audio', [warranty], { words: 'washing machine oven blender iron speaker sound box ওয়াশিং মেশিন ওভেন ব্লেন্ডার স্পিকার' }),
  ] },
  { id: 'home', icon: 'armchair', name: ['ঘরের জিনিস', 'Home'], words: 'home household ঘর', subs: [
    sub('furniture', 'আসবাবপত্র', 'Furniture', [text('material', 'কাঠ বা উপাদান', 'Material')], { words: 'furniture bed khat sofa almirah wardrobe table chair খাট সোফা আলমারি ওয়ারড্রব টেবিল চেয়ার শোকেস' }),
    sub('kitchen', 'রান্নাঘরের জিনিস', 'Kitchen', [], { words: 'kitchen gas stove cylinder চুলা সিলিন্ডার হাঁড়ি প্লেট' }),
    sub('decor', 'সাজসজ্জা ও বিছানাপত্র', 'Decor and bedding', [], { words: 'decor curtain carpet bedsheet পর্দা কার্পেট চাদর' }),
    sub('building', 'নির্মাণ সামগ্রী', 'Building materials', [qty], { units: ['total', 'piece', 'hajar', 'sqft', 'kg'], words: 'brick rod cement sand tiles door ইট রড সিমেন্ট বালু টাইলস দরজা' }),
  ] },
  { id: 'fashion', icon: 't-shirt', name: ['পোশাক ও সাজ', 'Fashion'], words: 'fashion clothes পোশাক', subs: [
    sub('women', 'মেয়েদের পোশাক', "Women's wear", [text('size', 'সাইজ', 'Size', { maxlength: 20 })], { words: 'saree sari three piece kurti শাড়ি থ্রি পিস কুর্তি বোরকা' }),
    sub('men', 'ছেলেদের পোশাক', "Men's wear", [text('size', 'সাইজ', 'Size', { maxlength: 20 })], { words: 'shirt pant panjabi shoes শার্ট প্যান্ট পাঞ্জাবি জুতা' }),
    sub('kids', 'বাচ্চাদের জিনিস', 'Baby and kids', [], { words: 'kids baby toys শিশু খেলনা' }),
    sub('jewellery', 'গয়না, ঘড়ি ও ব্যাগ', 'Jewellery, watches, bags', [], { words: 'jewellery gold watch bag গহনা সোনা স্বর্ণ ঘড়ি ব্যাগ' }),
    sub('beauty', 'প্রসাধনী', 'Beauty', [], { words: 'cosmetics beauty makeup মেকআপ কসমেটিকস' }),
  ] },
  { id: 'farm', icon: 'cow', name: ['কৃষি ও পশুপাখি', 'Farm and animals'], words: 'farm agriculture কৃষি', subs: [
    sub('cattle', 'গরু ও মহিষ', 'Cattle', [breed, weight, age, sel('sex', 'ধরন', 'Type', [['bull', 'ষাঁড়', 'Bull'], ['cow', 'গাভী', 'Cow'], ['calf', 'বাছুর', 'Calf']], { filter: true, card: true })], { ...plain, units: ['total', 'kg'], words: 'cow goru gorur cattle bull buffalo qurbani গরু কোরবানি কুরবানি মহিষ গাভী' }),
    sub('goat', 'ছাগল ও ভেড়া', 'Goats and sheep', [breed, weight, age], { ...plain, units: ['total', 'piece', 'kg'], words: 'goat chagol sheep khasi খাসি ছাগল ব্ল্যাক বেঙ্গল' }),
    sub('poultry', 'হাঁস, মুরগি ও কবুতর', 'Poultry and pigeons', [breed, qty], { ...plain, units: ['piece', 'total', 'kg'], words: 'chicken hen duck pigeon murgi মুরগি হাঁস কবুতর কোয়েল ডিম' }),
    sub('pets', 'পোষা প্রাণী ও পাখি', 'Pets', [breed, age], { ...plain, units: ['total', 'piece'], words: 'pet cat dog bird biral বিড়াল কুকুর পাখি অ্যাকুরিয়াম' }),
    sub('crops', 'ধান, সবজি ও ফল', 'Crops, vegetables, fruit', [qty], { ...plain, units: ['kg', 'mon', 'piece', 'total'], words: 'rice paddy vegetable fruit mango ধান চাল সবজি আম আলু পাট' }),
    sub('seeds', 'চারা, বীজ ও সার', 'Saplings, seeds, fertiliser', [qty], { ...plain, units: ['piece', 'hajar', 'kg', 'total'], words: 'seed plant sapling nursery fertilizer চারা বীজ নার্সারি সার গাছ' }),
    sub('hatchery', 'মাছ ও পোনা', 'Fish and fry', [qty], { ...plain, units: ['kg', 'hajar', 'mon', 'total'], words: 'fish mach pona fry hatchery মাছ পোনা রেণু চাঁচড়া হ্যাচারি' }),
    sub('farm-tools', 'কৃষি যন্ত্রপাতি', 'Farm machinery', [], { kinds: ['sell', 'rent', 'want'], words: 'pump tiller thresher পাওয়ার টিলার পাম্প মেশিন সেচ' }),
  ] },
  { id: 'jashore', icon: 'tree-palm', name: ['যশোরের বিশেষ', 'Jashore specials'], words: 'jashore jessore যশোর', subs: [
    sub('gur', 'খেজুরের গুড় ও রস', 'Date molasses', [sel('type', 'ধরন', 'Type', [['patali', 'পাটালি', 'Patali'], ['jhola', 'ঝোলা গুড়', 'Jhola gur'], ['ros', 'রস', 'Fresh sap']], { filter: true, card: true }), qty], { ...plain, units: ['kg', 'piece', 'total'], icon: 'drop', words: 'gur gud khejur patali molasses খেজুর গুড় পাটালি রস নলেন' }),
    sub('flowers', 'গদখালীর ফুল', 'Gadkhali flowers', [text('flower', 'কী ফুল', 'Flower', { suggest: ['গোলাপ', 'জারবেরা', 'গ্লাডিওলাস', 'রজনীগন্ধা', 'গাঁদা', 'চন্দ্রমল্লিকা'], card: true }), qty], { ...plain, units: ['piece', 'hajar', 'total'], icon: 'flower', words: 'flower ful rose gerbera gladiolus marigold tuberose ফুল গোলাপ জারবেরা গাঁদা রজনীগন্ধা গদখালি' }),
    sub('kantha', 'নকশি কাঁথা ও হাতের কাজ', 'Nakshi kantha', [text('size', 'সাইজ', 'Size', { maxlength: 30 })], { ...plain, units: ['piece', 'total'], icon: 'needle', words: 'nakshi kantha katha stitch handicraft jashore stitch নকশিকাঁথা যশোর স্টিচ সেলাই' }),
    sub('sweets', 'মিষ্টি ও ঘরের খাবার', 'Sweets and home food', [qty], { ...plain, units: ['kg', 'piece', 'total'], icon: 'cookie', words: 'sweet misti jamtola rosogolla food cake জামতলার রসগোল্লা মিষ্টি পিঠা কেক আচার' }),
  ] },
  { id: 'services', icon: 'wrench', name: ['সার্ভিস', 'Services'], words: 'service সেবা', subs: [
    sub('tutor', 'টিউশন ও কোচিং', 'Tutors and coaching', [text('subject', 'বিষয় ও ক্লাস', 'Subject and class')], { ...plain, kinds: ['offer', 'want'], units: ['month', 'hour'], words: 'tutor tuition teacher coaching টিউটর শিক্ষক প্রাইভেট পড়াতে' }),
    sub('repair', 'মিস্ত্রি ও মেরামত', 'Repairs and trades', [], { ...plain, kinds: ['offer', 'want'], units: ['job', 'day'], words: 'electrician plumber painter carpenter mistri ইলেকট্রিশিয়ান প্লাম্বার রাজমিস্ত্রি রং ফ্রিজ সার্ভিসিং' }),
    sub('transport', 'গাড়ি ভাড়া ও মালামাল পরিবহন', 'Transport and moving', [], { ...plain, kinds: ['offer', 'want'], units: ['job', 'day'], words: 'transport moving pickup rent a car বাসা বদল পরিবহন ভাড়া' }),
    sub('events', 'বিয়ে ও অনুষ্ঠান', 'Weddings and events', [], { ...plain, kinds: ['offer', 'want'], units: ['job', 'day'], words: 'wedding event photography catering decorator বিয়ে ফটোগ্রাফি ডেকোরেটর বাবুর্চি' }),
    sub('digital', 'কম্পিউটার ও ডিজাইনের কাজ', 'IT and design', [], { ...plain, kinds: ['offer', 'want'], units: ['job', 'hour', 'month'], words: 'website design print freelancing typing ডিজাইন প্রিন্ট ওয়েবসাইট' }),
    sub('other-service', 'অন্যান্য সার্ভিস', 'Other services', [], { ...plain, kinds: ['offer', 'want'], units: ['job', 'hour', 'day', 'month'], words: '' }),
  ] },
  { id: 'jobs', icon: 'briefcase', name: ['চাকরি', 'Jobs'], words: 'job chakri work চাকরি কাজ', subs: [
    sub('fulltime', 'ফুল টাইম', 'Full time', [text('company', 'প্রতিষ্ঠানের নাম', 'Company', { card: true }), text('education', 'শিক্ষাগত যোগ্যতা', 'Education'), text('experience', 'অভিজ্ঞতা', 'Experience')], { ...plain, kinds: ['hire', 'seek'], units: ['month'], words: 'full time চাকুরি নিয়োগ' }),
    sub('parttime', 'পার্ট টাইম', 'Part time', [text('company', 'প্রতিষ্ঠানের নাম', 'Company', { card: true }), text('hours', 'সময়', 'Hours')], { ...plain, kinds: ['hire', 'seek'], units: ['month', 'day', 'hour'], words: 'part time' }),
    sub('daily', 'দিনমজুর ও ড্রাইভার', 'Daily work and drivers', [], { ...plain, kinds: ['hire', 'seek'], units: ['day', 'month'], words: 'driver labour worker ড্রাইভার শ্রমিক কর্মচারী' }),
  ] },
  { id: 'hobby', icon: 'soccer-ball', name: ['বই, খেলা ও শখ', 'Books, sport, hobbies'], words: 'hobby শখ', subs: [
    sub('books', 'বই ও স্টেশনারি', 'Books', [text('writer', 'লেখক বা ক্লাস', 'Author or class')], { words: 'book boi admission guide বই গাইড ভর্তি নোট' }),
    sub('sports', 'খেলাধুলা ও জিম', 'Sports and gym', [], { words: 'sport cricket bat football gym badminton ক্রিকেট ব্যাট ফুটবল জিম' }),
    sub('music', 'গান-বাজনার যন্ত্র', 'Musical instruments', [], { words: 'guitar harmonium tabla keyboard গিটার হারমোনিয়াম তবলা' }),
    sub('games', 'গেম ও কনসোল', 'Games and consoles', [], { words: 'playstation ps4 ps5 xbox game console গেম' }),
    sub('collect', 'সংগ্রহের জিনিস ও অন্যান্য', 'Collectibles and other', [], { words: 'antique coin stamp art পুরাতন কয়েন অ্যান্টিক' }),
  ] },
  { id: 'business', icon: 'storefront', name: ['ব্যবসা ও মেশিন', 'Business'], words: 'business ব্যবসা', subs: [
    sub('machine', 'মেশিন ও যন্ত্রপাতি', 'Machinery', [], { kinds: ['sell', 'rent', 'want'], words: 'machine sewing printing lathe মেশিন সেলাই মেশিন যন্ত্রপাতি' }),
    sub('shop-goods', 'দোকানের মাল ও ফিটিংস', 'Shop goods and fittings', [qty], { units: ['total', 'piece', 'kg', 'dozen'], words: 'wholesale stock rack counter পাইকারি স্টক শোকেস র‍্যাক' }),
    sub('running', 'চালু ব্যবসা', 'Running businesses', [], { ...plain, units: ['total'], words: 'business for sale চালু দোকান বিক্রি' }),
  ] },
];

export const KINDS = {
  sell: { label: ['বিক্রি', 'For sale'], post: ['বিক্রি করব', 'I am selling'] },
  rent: { label: ['ভাড়া', 'For rent'], post: ['ভাড়া দেব', 'I am renting out'] },
  want: { label: ['কিনতে চাই', 'Wanted'], post: ['কিনতে বা নিতে চাই', 'I am looking for it'] },
  offer: { label: ['সার্ভিস', 'Service'], post: ['সার্ভিস দিই', 'I provide this'] },
  hire: { label: ['লোক চাই', 'Hiring'], post: ['লোক নেব', 'I am hiring'] },
  seek: { label: ['কাজ চাই', 'Seeking work'], post: ['কাজ খুঁজছি', 'I am looking for work'] },
};
export const UNITS = {
  total: ['', ''], piece: ['প্রতি পিস', 'per piece'], kg: ['প্রতি কেজি', 'per kg'], mon: ['প্রতি মণ', 'per maund'], dozen: ['প্রতি ডজন', 'per dozen'], hajar: ['প্রতি হাজার', 'per 1,000'],
  shotok: ['প্রতি শতক', 'per decimal'], katha: ['প্রতি কাঠা', 'per katha'], bigha: ['প্রতি বিঘা', 'per bigha'], sqft: ['প্রতি স্কয়ার ফুট', 'per sq ft'],
  month: ['মাসে', 'a month'], day: ['দিনে', 'a day'], hour: ['ঘণ্টায়', 'an hour'], year: ['বছরে', 'a year'], job: ['কাজপ্রতি', 'per job'],
};
export const RENT_UNITS = ['month', 'day', 'year'];
export const PRICE_TYPES = {
  fixed: ['এক দাম', 'Fixed price'], negotiable: ['দরদাম চলবে', 'Negotiable'], ask: ['আলোচনা সাপেক্ষে', 'Price on request'], free: ['ফ্রি', 'Free'],
};
export const CONDITIONS = { new: ['নতুন', 'New'], used: ['ব্যবহৃত', 'Used'] };

const catIndex = new Map(CATEGORIES.map((c) => [c.id, c]));
const subIndex = new Map(CATEGORIES.flatMap((c) => c.subs.map((s) => [s.id, { ...s, cat: c }])));
export const getCat = (id) => catIndex.get(id);
export const getSub = (id) => subIndex.get(id);
export const unitsFor = (s, kind) => (kind === 'rent' ? RENT_UNITS : s.units);

// Words people use for the same thing, in Bangla, English and Banglish. A search for one finds the others.
export const SYNONYMS = [
  ['bike', 'motorcycle', 'motorbike', 'বাইক', 'মোটরসাইকেল', 'হোন্ডা'], ['cycle', 'bicycle', 'সাইকেল', 'বাইসাইকেল'], ['car', 'gari', 'গাড়ি', 'কার'],
  ['flat', 'apartment', 'ফ্ল্যাট', 'অ্যাপার্টমেন্ট', 'এপার্টমেন্ট'], ['basa', 'basha', 'বাসা', 'tolet', 'to-let'], ['bari', 'house', 'বাড়ি'], ['jomi', 'jami', 'land', 'plot', 'জমি', 'প্লট'], ['vara', 'bhara', 'rent', 'ভাড়া'], ['mess', 'hostel', 'মেস', 'হোস্টেল'], ['dokan', 'shop', 'দোকান'],
  ['phone', 'ফোন', 'mobile', 'মোবাইল', 'মোবাইল ফোন'], ['iphone', 'আইফোন'], ['laptop', 'ল্যাপটপ'], ['computer', 'pc', 'কম্পিউটার', 'desktop'], ['tv', 'television', 'টিভি', 'টেলিভিশন'], ['fridge', 'refrigerator', 'ফ্রিজ'], ['ac', 'এসি'], ['camera', 'ক্যামেরা', 'dslr'],
  ['sofa', 'সোফা'], ['khat', 'bed', 'খাট', 'বেড'], ['almirah', 'almari', 'wardrobe', 'আলমারি', 'ওয়ারড্রব'], ['table', 'টেবিল'], ['chair', 'চেয়ার'], ['furniture', 'আসবাব', 'ফার্নিচার'],
  ['goru', 'cow', 'গরু', 'cattle'], ['chagol', 'goat', 'ছাগল', 'খাসি', 'khasi'], ['murgi', 'chicken', 'মুরগি'], ['kobutor', 'pigeon', 'কবুতর'], ['biral', 'cat', 'বিড়াল'], ['mach', 'fish', 'মাছ', 'পোনা', 'pona'],
  ['gur', 'gud', 'গুড়', 'পাটালি', 'patali'], ['ful', 'phul', 'flower', 'ফুল'], ['golap', 'rose', 'গোলাপ'], ['kantha', 'katha', 'কাঁথা'], ['misti', 'mishti', 'sweet', 'মিষ্টি'],
  ['tuition', 'tutor', 'টিউশন', 'টিউটর'], ['chakri', 'job', 'চাকরি', 'চাকুরি'], ['boi', 'book', 'বই'], ['ghori', 'watch', 'ঘড়ি'], ['saree', 'sari', 'শাড়ি'],
  ['yamaha', 'ইয়ামাহা'], ['suzuki', 'সুজুকি'], ['bajaj', 'বাজাজ'], ['pulsar', 'পালসার'], ['gixxer', 'জিক্সার'], ['samsung', 'স্যামসাং'], ['walton', 'ওয়ালটন'], ['toyota', 'টয়োটা'], ['xiaomi', 'redmi', 'শাওমি', 'রেডমি'],
];
