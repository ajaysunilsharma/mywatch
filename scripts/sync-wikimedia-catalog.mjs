import fs from 'node:fs';
import path from 'node:path';

/**
 * ApexDial Media Catalog Sync
 * Uses en.wikipedia.org/w/api.php (which natively proxies Wikimedia Commons
 * File: metadata and works even when commons.wikimedia.org is reset by ISPs)
 * and resolves direct https://upload.wikimedia.org/... URLs plus exact CC
 * license and author attribution.
 *
 * Usage:
 *   node scripts/sync-wikimedia-catalog.mjs
 */
const seedPath = path.resolve('backend/src/main/resources/seed/watches.json');
const watches = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

const API_BASES = [
  'https://en.wikipedia.org/w/api.php',
  'https://commons.wikimedia.org/w/api.php',
];
const UA = 'ApexDialCatalogBuilder/1.0 (https://apexdial.com; apexdial1@gmail.com)';
const ALLOWED_LICENSES = /(cc0|cc-zero|public domain|cc by|cc-by|pd-)/i;
const BAD_TITLE = /(logo|icon|symbol|flag|diagram|map|coat_of_arms|signature|patent|poster|store|boutique|building|factory|box|billboard|window|sign|book|brochure|chart|plaque|monument|grave|person|portrait|museum|painting|james_tissot|illegally|copied|counterfeit|fake|replica|tomb)/i;

const strip = (s = '') => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const href = (s = '') => {
  const m = s.match(/href="([^"]+)"/);
  if (!m) return '';
  if (m[1].startsWith('//')) return 'https:' + m[1];
  if (m[1].startsWith('/')) return 'https://commons.wikimedia.org' + m[1];
  return m[1];
};

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

let preferredApiIdx = 0;

async function apiGet(paramsObj) {
  const qs = new URLSearchParams({ format: 'json', origin: '*', ...paramsObj }).toString();
  for (let attempt = 0; attempt < API_BASES.length; attempt++) {
    const idx = (preferredApiIdx + attempt) % API_BASES.length;
    const url = `${API_BASES[idx]}?${qs}`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      preferredApiIdx = idx;
      return await res.json();
    } catch {
      // Try next endpoint
    }
  }
  return null;
}

function extractFileMeta(page, requireCommonsCheck = true) {
  const info = page?.imageinfo?.[0];
  if (!info) return null;
  const mime = info.mime || '';
  if (!/^image\/(jpeg|png|webp)$/i.test(mime)) return null;
  if ((info.width || 0) < 350 || (info.height || 0) < 350) return null;
  const directUrl = info.thumburl || info.url || '';
  if (!/^https:\/\/(upload|thumb)\.wikimedia\.org\//i.test(directUrl)) return null;

  const meta = info.extmetadata || {};
  const license = strip(meta.LicenseShortName?.value || '');
  if (requireCommonsCheck && !ALLOWED_LICENSES.test(license)) return null;

  const artistHtml = meta.Artist?.value || '';
  const artist = strip(artistHtml) || 'Wikimedia Commons contributor';
  const artistUrl = extractSafeUrl(href(artistHtml)) || info.descriptionurl;

  return {
    thumbnailUrl: directUrl,
    imageSourceUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    imageAuthor: artist.slice(0, 120),
    imageAuthorUrl: artistUrl,
    imageLicense: (license || 'Wikimedia Commons').slice(0, 80),
    imageLicenseUrl: strip(meta.LicenseUrl?.value || '') || info.descriptionurl,
  };
}

function extractSafeUrl(u) {
  if (!u || !/^https?:\/\//i.test(u)) return '';
  return u;
}

function fileTitleFromWatch(watch) {
  if (watch.imageSourceUrl && watch.imageSourceUrl.includes('/wiki/File:')) {
    const raw = watch.imageSourceUrl.split('/wiki/')[1];
    return decodeURIComponent(raw);
  }
  if (watch.thumbnailUrl && watch.thumbnailUrl.includes('Special:FilePath/')) {
    const raw = watch.thumbnailUrl.split('Special:FilePath/')[1].split('?')[0];
    return 'File:' + decodeURIComponent(raw);
  }
  return null;
}

async function resolveExactFile(title) {
  const data = await apiGet({
    action: 'query',
    titles: title.replace(/_/g, ' '),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '900',
  });
  const pages = Object.values(data?.query?.pages || {});
  if (!pages.length || !pages[0].imageinfo?.length) return null;
  return extractFileMeta(pages[0], true);
}

async function searchWatchPhoto(brand, model) {
  const cleanModel = model.replace(/['()]/g, '').replace(/\b(Large|Version 7|Mission to the Moon|President|Spring|Blue Gilt|40mm|41mm|42mm|38mm|39|43|150M|Legacy)\b/gi, '').replace(/\s+/g, ' ').trim();
  const queries = [
    `${brand} ${cleanModel}`,
    `${brand} ${cleanModel.split(' ')[0]} watch`,
  ];
  const brandFirst = brand.toLowerCase().split(/[\s.&]+/)[0];

  for (const q of queries) {
    const data = await apiGet({
      action: 'query',
      generator: 'search',
      gsrnamespace: '6',
      gsrlimit: '10',
      gsrsearch: `${q} filetype:bitmap`,
      prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata',
      iiurlwidth: '900',
    });
    const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
    for (const p of pages) {
      const title = p.title || '';
      if (BAD_TITLE.test(title)) continue;
      if (!title.toLowerCase().includes(brandFirst)) continue;
      const meta = extractFileMeta(p, true);
      if (meta) return meta;
    }
    await delay(140);
  }
  return null;
}

let resolvedDirect = 0;
let newlyFound = 0;
let clearedUnverified = 0;
let stillMissing = 0;

for (const w of watches) {
  try {
    const alreadyDirect = /^https:\/\/(upload|thumb)\.wikimedia\.org\//i.test(w.thumbnailUrl || '') && w.imageLicense && w.imageLicense !== 'Verify on Commons' && w.imageLicense !== 'Wikimedia Commons';
    if (alreadyDirect) {
      console.log(`SKIP  ${w.brand} - ${w.model} (already verified)`);
      continue;
    }

    const existingTitle = fileTitleFromWatch(w);
    if (existingTitle) {
      const meta = await resolveExactFile(existingTitle);
      if (meta) {
        Object.assign(w, meta);
        resolvedDirect++;
        console.log(`OK    ${w.brand} - ${w.model} [${meta.imageLicense}]`);
        await delay(120);
        continue;
      } else {
        // Don't leave broken Special:FilePath or non-CC file behind
        w.thumbnailUrl = null;
        clearedUnverified++;
        console.log(`DROP  ${w.brand} - ${w.model} (existing file missing/non-CC, searching…)`);
      }
    }

    const found = await searchWatchPhoto(w.brand, w.model);
    if (found) {
      Object.assign(w, found);
      newlyFound++;
      console.log(`FOUND ${w.brand} - ${w.model} [${found.imageLicense}]`);
    } else {
      stillMissing++;
      console.log(`MISS  ${w.brand} - ${w.model}`);
    }
  } catch (err) {
    stillMissing++;
    console.warn(`ERR   ${w.brand} - ${w.model}: ${err.message}`);
  }
  await delay(140);
}

fs.writeFileSync(seedPath, JSON.stringify(watches, null, 2), 'utf8');
console.log(`\nDONE!`);
console.log(`  Resolved direct upload.wikimedia.org URLs: ${resolvedDirect}`);
console.log(`  Newly discovered CC photos:                ${newlyFound}`);
console.log(`  Cleared broken/non-CC existing links:      ${clearedUnverified}`);
console.log(`  Still using custom SVG fallback:           ${stillMissing}`);
console.log(`  Total watches with direct CC photos:       ${watches.filter((x) => /^https:\/\/(upload|thumb)\.wikimedia\.org\//i.test(x.thumbnailUrl || '')).length} / ${watches.length}`);
