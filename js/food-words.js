// The words people here use for food and for kinds of business, in both languages. Shared by js/read-business.js (an owner
// describes their business) and js/find-again.js (a visitor remembers what they bought). Works with no signal.
import { latinDigits } from './listing.js';

// [English names, Arabic names]: the first of each is the one we write
export const FOODS = [
  [['coffee'], ['قهوة']], [['arabic coffee', 'gahwa'], ['قهوة عربية']], [['karak', 'karak tea', 'chai karak'], ['كرك', 'شاي كرك']], [['tea', 'chai'], ['شاي']],
  [['latte'], ['لاتيه']], [['cappuccino'], ['كابتشينو']], [['espresso'], ['إسبريسو']], [['matcha'], ['ماتشا']],
  [['water'], ['ماء', 'مياه']], [['juice'], ['عصير']], [['lemon mint'], ['ليمون بالنعناع', 'ليمون نعناع']], [['ice cream'], ['آيس كريم', 'بوظة', 'مثلجات']],
  [['luqaimat', 'lugaimat', 'legaimat'], ['لقيمات']], [['dates'], ['تمر', 'تمور', 'رطب']], [['honey'], ['عسل']], [['cake'], ['كيك', 'كعكة']], [['kunafa', 'knafeh'], ['كنافة']],
  [['sweets', 'dessert'], ['حلويات', 'حلوى']], [['bread'], ['خبز']], [['cheese bread'], ['خبز بالجبن']], [['samosa', 'sambousa'], ['سمبوسة', 'سمبوسك']],
  [['machboos', 'majboos'], ['مجبوس', 'مكبوس']], [['biryani', 'biriyani'], ['برياني']], [['mandi'], ['مندي']], [['rice'], ['أرز', 'رز', 'عيش']], [['harees'], ['هريس']],
  [['shawarma', 'shawerma'], ['شاورما']], [['falafel'], ['فلافل']], [['burger'], ['برجر', 'برغر']], [['pizza'], ['بيتزا']], [['sandwich'], ['ساندويتش', 'سندويش']],
  [['chicken'], ['دجاج']], [['meat'], ['لحم']], [['fish'], ['سمك']], [['grill', 'grills', 'kebab'], ['مشاوي', 'كباب']], [['breakfast'], ['فطور']], [['snacks'], ['وجبات خفيفة']],
  [['souvenir', 'souvenirs', 'gift', 'gifts'], ['هدايا', 'هدية', 'تذكار']], [['perfume', 'oud'], ['عطر', 'عود']], [['incense', 'bukhoor'], ['بخور']],
];

// kind (js/listing.js KINDS) → the words that say it
export const KIND_WORDS = {
  cafe: ['cafe', 'cafeteria', 'café', 'coffee shop', 'coffee house', 'مقهى', 'كافيه', 'كوفي', 'كافتيريا'],
  restaurant: ['restaurant', 'kitchen', 'grill house', 'مطعم', 'مطبخ'],
  stall: ['stall', 'kiosk', 'food truck', 'truck', 'cart', 'كشك', 'عربة', 'عربة طعام', 'بسطة'],
  shop: ['shop', 'store', 'bakery', 'market', 'grocery', 'محل', 'متجر', 'مخبز', 'بقالة', 'دكان'],
  farm: ['farm', 'مزرعة'],
  hotel: ['hotel', 'camp', 'resort', 'فندق', 'مخيم', 'منتجع'],
  tour: ['tours', 'tour', 'car hire', 'car rental', 'رحلات', 'جولات', 'تأجير سيارات'],
};

// One spelling for matching: small letters, no accents or Arabic vowel marks, and the Arabic letters people swap made the same.
export const plain = text => latinDigits(text).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[’'`]/g, '');

export const isArabic = text => /[\u0621-\u064a]/.test(text);

// The other language's name of a dish we know exactly: "karak" → { en: 'Karak', ar: 'كرك' }; null for anything else.
export function dish(text) {
  const said = plain(text).trim();
  const found = FOODS.find(names => names.some(list => list.some(n => plain(n) === said)));
  return found ? { en: found[0][0][0].toUpperCase() + found[0][0].slice(1), ar: found[1][0] } : null;
}
