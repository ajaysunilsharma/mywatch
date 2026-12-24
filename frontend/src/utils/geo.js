import { getGeo } from './api';

const GEO_CACHE_KEY = 'apexdial_geo_v1';

function fallbackFromTimezone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const isIndia = tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta';
    return {
      country: isIndia ? 'IN' : 'GLOBAL',
      detected: false,
      isIndia,
      suggestedCurrency: isIndia ? 'INR' : 'USD',
      suggestedPreset: isIndia ? 'india-favs' : 'all',
    };
  } catch {
    return {
      country: 'UNKNOWN',
      detected: false,
      isIndia: true,
      suggestedCurrency: 'INR',
      suggestedPreset: 'india-favs',
    };
  }
}

export function getCachedGeo() {
  try {
    const raw = sessionStorage.getItem(GEO_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.isIndia === 'boolean' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Resolves visitor geo once per browser session using Cloudflare's CF-IPCountry
 * header via GET /api/meta/geo, falling back to browser timezone if CF header
 * is unavailable (e.g. localhost or proxy stripping).
 */
export async function detectVisitorGeo() {
  const cached = getCachedGeo();
  if (cached) return cached;

  let result;
  try {
    const res = await getGeo();
    const d = res.data || {};
    if (d.detected) {
      result = {
        country: d.country,
        detected: true,
        isIndia: !!d.isIndia,
        suggestedCurrency: d.suggestedCurrency || (d.isIndia ? 'INR' : 'USD'),
        suggestedPreset: d.suggestedPreset || (d.isIndia ? 'india-favs' : 'all'),
      };
    } else {
      result = fallbackFromTimezone();
    }
  } catch {
    result = fallbackFromTimezone();
  }

  try {
    sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(result));
  } catch {
    // ignore storage errors
  }
  return result;
}
