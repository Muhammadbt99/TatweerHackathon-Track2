// Reads a price as people type it (js/left.js, js/listing.js).
export const MOST_SALE = 1000;

// What an owner types as a price: "25", "٢٥٫٥", "12,5" or "25 Dh". null when empty, NaN when it is not a price we can use.
export function readPrice(text, least = 1, most = MOST_SALE) {
  const plain = String(text ?? '').replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0)
    .replace(/٫/g, '.').replace(/٬/g, ',').replace(/dhs?\.?|aed|درهم|د\.إ\.?|\s/gi, '');
  if (!plain) return null;
  const price = /^\d+,\d{1,2}$/.test(plain) ? Number(plain.replace(',', '.')) // 12,5 is twelve and a half
    : /^\d{1,3}(,\d{3})*(\.\d+)?$|^\d+(\.\d*)?$/.test(plain) ? Number(plain.replace(/,/g, '')) : NaN;
  return price >= least && price <= most ? price : NaN;
}
