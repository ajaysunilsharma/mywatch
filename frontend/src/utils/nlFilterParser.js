/**
 * Parses natural-language watch discovery prompts into structured filter params.
 * Examples:
 *  - "most loved watch under $1000" -> { sort: 'top', maxPrice: 1000 }
 *  - "best rolex ever" -> { sort: 'top', brand: 'Rolex' }
 *  - "japanese divers under 800" -> { country: 'Japan', style: 'Diver', maxPrice: 800 }
 *  - "dress watch between $300 and $3000" -> { style: 'Dress', minPrice: 300, maxPrice: 3000 }
 *  - "holy trinity" -> { brand: 'Patek Philippe,Audemars Piguet,Vacheron Constantin' }
 */

const KNOWN_BRANDS = [
  ['audemars piguet', 'Audemars Piguet'],
  ['vacheron constantin', 'Vacheron Constantin'],
  ['delhi watch company', 'Delhi Watch Company'],
  ['jaeger-lecoultre', 'Jaeger-LeCoultre'],
  ['a. lange & söhne', 'A. Lange & Söhne'],
  ['patek philippe', 'Patek Philippe'],
  ['christopher ward', 'Christopher Ward'],
  ['grand seiko', 'Grand Seiko'],
  ['tag heuer', 'TAG Heuer'],
  ['longines', 'Longines'],
  ['hamilton', 'Hamilton'],
  ['breitling', 'Breitling'],
  ['blancpain', 'Blancpain'],
  ['junghans', 'Junghans'],
  ['fastrack', 'Fastrack'],
  ['cartier', 'Cartier'],
  ['panerai', 'Panerai'],
  ['marathon', 'Marathon'],
  ['citizen', 'Citizen'],
  ['bulova', 'Bulova'],
  ['sonata', 'Sonata'],
  ['fossil', 'Fossil'],
  ['baltic', 'Baltic'],
  ['orient', 'Orient'],
  ['tissot', 'Tissot'],
  ['rolex', 'Rolex'],
  ['omega', 'Omega'],
  ['seiko', 'Seiko'],
  ['tudor', 'Tudor'],
  ['casio', 'Casio'],
  ['timex', 'Timex'],
  ['titan', 'Titan'],
  ['nomos', 'Nomos'],
  ['stowa', 'Stowa'],
  ['zenith', 'Zenith'],
  ['rado', 'Rado'],
  ['oris', 'Oris'],
  ['sinn', 'Sinn'],
  ['laco', 'Laco'],
  ['hmt', 'HMT'],
  ['dwc', 'Delhi Watch Company'],
  ['iwc', 'IWC'],
  ['jlc', 'Jaeger-LeCoultre'],
  ['ap', 'Audemars Piguet'],
  ['patek', 'Patek Philippe'],
  ['lange', 'A. Lange & Söhne'],
];

const STYLE_MAP = [
  [/\b(dive|diver|divers|diving)\b/i, 'Diver'],
  [/\b(dress|formal|classic|bauhaus|for her|women|womens|women's|ladies|lady)\b/i, 'Dress'],
  [/\b(chrono|chronograph|chronographs|racing|moonwatch)\b/i, 'Chronograph'],
  [/\b(field|military|army|explorer)\b/i, 'Field'],
  [/\b(pilot|pilots|aviation|flieger|aviator)\b/i, 'Pilot'],
  [/\b(gmt|travel|dual time|world time)\b/i, 'GMT'],
  [/\b(integrated|sports steel|genta)\b/i, 'Integrated'],
  [/\b(everyday|daily|gada|one-watch|one watch)\b/i, 'Everyday'],
  [/\b(digital|g-shock|gshock|casioak)\b/i, 'Digital'],
];

const MOVEMENT_MAP = [
  [/\b(spring drive)\b/i, 'Spring Drive'],
  [/\b(digital quartz)\b/i, 'Digital Quartz'],
  [/\b(solar|eco-drive|ecodrive)\b/i, 'Solar'],
  [/\b(automatic|auto|self-winding|mechanical)\b/i, 'Automatic'],
  [/\b(manual|hand-wound|hand wound)\b/i, 'Manual'],
  [/\b(quartz|battery)\b/i, 'Quartz'],
];

const COUNTRY_MAP = [
  [/\b(india|indian)\b/i, 'India'],
  [/\b(swiss|switzerland)\b/i, 'Switzerland'],
  [/\b(japan|japanese|jdm)\b/i, 'Japan'],
  [/\b(german|germany|glashütte|glashutte|bauhaus)\b/i, 'Germany'],
  [/\b(american|usa|us)\b/i, 'USA'],
  [/\b(italian|italy)\b/i, 'Italy'],
];

function parseMoney(raw) {
  const num = parseFloat(raw.replace(/,/g, ''));
  if (Number.isNaN(num)) return null;
  if (/k$/i.test(raw)) return num * 1000;
  return num;
}

export function parseNaturalQuery(input, availableBrands = []) {
  const text = (input || '').trim();
  if (!text) return {};
  const lower = text.toLowerCase();
  const parsed = {};

  // Special enthusiast shortcuts
  if (/\bholy trinity\b/i.test(text)) {
    parsed.brand = 'Patek Philippe,Audemars Piguet,Vacheron Constantin';
  } else {
    const matchedBrands = [];
    for (const [needle, canonical] of KNOWN_BRANDS) {
      const re = new RegExp(`\\b${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(lower)) {
        if (!matchedBrands.includes(canonical)) matchedBrands.push(canonical);
      }
    }
    // Also match dynamic DB brands
    for (const b of availableBrands) {
      const re = new RegExp(`\\b${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(lower) && !matchedBrands.includes(b)) matchedBrands.push(b);
    }
    if (matchedBrands.length) parsed.brand = matchedBrands.join(',');
  }

  for (const [re, style] of STYLE_MAP) {
    if (re.test(text)) { parsed.style = style; break; }
  }
  for (const [re, movement] of MOVEMENT_MAP) {
    if (re.test(text)) { parsed.movement = movement; break; }
  }
  for (const [re, country] of COUNTRY_MAP) {
    if (re.test(text)) { parsed.country = country; break; }
  }

  // Price range: "between $500 and $2000" or "$500 - $2000"
  const betweenMatch = text.match(/(?:between\s+)?\$?([\d,]+k?)\s*(?:and|to|-)\s*\$?([\d,]+k?)/i);
  if (betweenMatch) {
    const a = parseMoney(betweenMatch[1]);
    const b = parseMoney(betweenMatch[2]);
    if (a !== null && b !== null) {
      parsed.minPrice = Math.min(a, b);
      parsed.maxPrice = Math.max(a, b);
    }
  } else {
    const underMatch = text.match(/(?:under|below|less than|max|up to|<=?)\s*\$?([\d,]+k?)/i);
    if (underMatch) {
      const val = parseMoney(underMatch[1]);
      if (val !== null) parsed.maxPrice = val;
    }
    const overMatch = text.match(/(?:over|above|more than|min|at least|>=?)\s*\$?([\d,]+k?)/i);
    if (overMatch) {
      const val = parseMoney(overMatch[1]);
      if (val !== null) parsed.minPrice = val;
    }
  }

  // Intent-based sorting
  if (/\b(cheapest|most affordable|budget|lowest price|value)\b/i.test(text)) {
    parsed.sort = 'price_asc';
  } else if (/\b(most expensive|luxury|grail|highest price|expensive)\b/i.test(text)) {
    parsed.sort = 'price_desc';
  } else if (/\b(most reviewed|most discussed|talked about)\b/i.test(text)) {
    parsed.sort = 'reviews';
  } else if (/\b(newest|latest|recent)\b/i.test(text)) {
    parsed.sort = 'newest';
  } else if (/\b(most loved|best|top|greatest|iconic|goat|favorite|favourite)\b/i.test(text)) {
    parsed.sort = 'top';
  }

  // If nothing structured matched, treat as keyword search
  const hasStructured = parsed.brand || parsed.style || parsed.movement || parsed.country || parsed.minPrice !== undefined || parsed.maxPrice !== undefined || parsed.sort;
  if (!hasStructured) {
    parsed.q = text;
  }

  return parsed;
}

const USD_TO_INR = 84;
const CURRENCY_KEY = 'apexdial_currency_v2';
let runtimeDefaultCurrency = null;

export function hasSavedCurrency() {
  try {
    const saved = localStorage.getItem(CURRENCY_KEY);
    return saved === 'USD' || saved === 'INR';
  } catch {
    return false;
  }
}

export function applyGeoDefaultCurrency(currency) {
  if (hasSavedCurrency()) return;
  const next = currency === 'INR' ? 'INR' : 'USD';
  runtimeDefaultCurrency = next;
  window.dispatchEvent(new CustomEvent('apexdial:currency-change', { detail: next }));
}

export function getCurrency() {
  try {
    const saved = localStorage.getItem(CURRENCY_KEY);
    if (saved === 'USD' || saved === 'INR') return saved;
  } catch {
    // ignore storage errors
  }
  return runtimeDefaultCurrency || 'INR';
}

export function setCurrency(currency) {
  const next = currency === 'INR' ? 'INR' : 'USD';
  try {
    localStorage.setItem(CURRENCY_KEY, next);
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent('apexdial:currency-change', { detail: next }));
}

export function formatPrice(priceUsd, currencyOverride) {
  if (priceUsd === null || priceUsd === undefined || Number.isNaN(Number(priceUsd))) {
    return '—';
  }
  const currency = currencyOverride || getCurrency();
  if (currency === 'INR') {
    const inr = Math.round((Number(priceUsd) * USD_TO_INR) / 50) * 50;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(inr);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(priceUsd));
}

export const INDIA_FAVORITE_BRANDS =
  'Titan,HMT,Fastrack,Sonata,Delhi Watch Company,Fossil,Rado,Tissot,Casio,Citizen';

export const POPULAR_PRESETS = [
  { id: 'india-favs', label: 'India Favorites', filters: { brand: INDIA_FAVORITE_BRANDS, sort: 'top' } },
  { id: 'all', label: 'All Icons', filters: { view: 'all' } },
  { id: 'india-made', label: 'Made in India', filters: { country: 'India', sort: 'top' } },
  { id: 'under-500', label: 'Under $500', filters: { maxPrice: 500, sort: 'top' } },
  { id: 'under-1000', label: 'Under $1,000', filters: { maxPrice: 1000, sort: 'top' } },
  { id: 'rolex', label: 'Best Rolex', filters: { brand: 'Rolex', sort: 'top' } },
  { id: 'divers', label: 'Iconic Divers', filters: { style: 'Diver', sort: 'top' } },
  { id: 'everyday', label: 'Everyday Classics', filters: { style: 'Everyday', sort: 'top' } },
  { id: 'gmt', label: 'GMT & Travel', filters: { style: 'GMT', sort: 'top' } },
  { id: 'dress', label: 'Dress Watches', filters: { style: 'Dress', sort: 'top' } },
  { id: 'holy-trinity', label: 'Holy Trinity', filters: { brand: 'Patek Philippe,Audemars Piguet,Vacheron Constantin', sort: 'top' } },
  { id: 'japan', label: 'Japanese Icons', filters: { country: 'Japan', sort: 'top' } },
  { id: 'germany', label: 'German Craft', filters: { country: 'Germany', sort: 'top' } },
  { id: 'reviews', label: 'Most Reviewed', filters: { sort: 'reviews' } },
];
