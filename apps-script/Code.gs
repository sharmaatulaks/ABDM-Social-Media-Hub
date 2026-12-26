/**
 * ABDM Social Media Post Hub — Google Sheets Live Cloud Sync (Apps Script)
 *
 * 5-Minute Setup:
 *   1. Create a new Google Sheet (e.g., "ABDM Social Media Posts")
 *   2. Click Extensions -> Apps Script
 *   3. Delete the placeholder code, paste this ENTIRE file, and Save (Ctrl+S)
 *   4. Click Deploy -> New deployment -> Select type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 *      - Click Deploy (authorize when prompted)
 *   5. Copy the Web App URL (MUST end with /exec)
 *   6. Open ABDM Social Media Hub -> Admin Login -> Google Sheet Cloud Sync:
 *      - Paste the /exec URL & Admin Secret Key (default: Admin@2026)
 *      - Click "Test & Save", then click "Push All Posts to Sheet" once!
 *
 * From then on, every post added/edited/deleted in Admin Login syncs
 * INSTANTLY to this Google Sheet and appears in EVERY browser & phone!
 * You can also edit rows directly inside the Google Sheet anytime.
 */

const CONFIG = {
  POSTS_SHEET: 'Posts',
  CHANNELS_SHEET: 'Channels',
  CACHE_KEY: 'ABDM_SOCIAL_HUB_DATA_V1',
  CACHE_TTL_SEC: 120, // 2 minutes public cache; every Admin write busts cache immediately
  ADMIN_SECRET_PROP: 'SOCIAL_HUB_ADMIN_SECRET',
  DEFAULT_ADMIN_SECRET: 'Admin@2026', // Change anytime via Project Settings -> Script Properties
  VERSION: '1.0.0'
};

const POST_HEADERS = [
  'Date',
  'Platform',
  'Post URL',
  'Title',
  'Campaign',
  'Media Type',
  'Caption',
  'Image URL',
  'Embed URL',
  'Date Source'
];

const CHANNEL_HEADERS = ['Platform', 'Handle', 'Profile URL'];

const DEFAULT_CHANNELS = [
  ['Instagram', '@abdm_dnhdd', 'https://www.instagram.com/abdm_dnhdd/'],
  ['X', '@abdm_dnhdd', 'https://x.com/abdm_dnhdd'],
  ['Facebook', 'Ayushman Dnhdd', 'https://www.facebook.com/profile.php?id=61551179023936'],
  ['LinkedIn', 'ABDM_DNH&DD', 'https://www.linkedin.com/company/abdm-dnh-dd/']
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('ABDM Social Hub')
    .addItem('Initialize / Repair Sheet Tabs', 'setupSheets')
    .addItem('Clean _x000d_ Line Breaks', 'cleanLegacyLineBreaks')
    .addItem('Refresh Live Website Cache', 'bustCache_')
    .addToUi();
}

function getAdminSecret_() {
  const props = PropertiesService.getScriptProperties();
  return props.getProperty(CONFIG.ADMIN_SECRET_PROP) || CONFIG.DEFAULT_ADMIN_SECRET;
}

function isAuthorized_(secret) {
  if (!secret) return false;
  return String(secret).trim() === String(getAdminSecret_()).trim();
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function cleanText_(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/_x000d_/gi, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

function formatDateIso_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, 'Asia/Kolkata', 'yyyy-MM-dd');
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return Utilities.formatDate(d, 'Asia/Kolkata', 'yyyy-MM-dd');
  }
  return s;
}

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let postsSh = ss.getSheetByName(CONFIG.POSTS_SHEET);
  if (!postsSh) {
    postsSh = ss.insertSheet(CONFIG.POSTS_SHEET);
  }
  if (postsSh.getLastRow() === 0) {
    postsSh.getRange(1, 1, 1, POST_HEADERS.length).setValues([POST_HEADERS]);
    postsSh.getRange(1, 1, 1, POST_HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#0b3558')
      .setFontColor('#ffffff');
    postsSh.setFrozenRows(1);
    postsSh.setColumnWidth(1, 105);
    postsSh.setColumnWidth(2, 95);
    postsSh.setColumnWidth(3, 300);
    postsSh.setColumnWidth(4, 260);
    postsSh.setColumnWidth(5, 130);
    postsSh.setColumnWidth(6, 95);
    postsSh.setColumnWidth(7, 360);
  }

  let chSh = ss.getSheetByName(CONFIG.CHANNELS_SHEET);
  if (!chSh) {
    chSh = ss.insertSheet(CONFIG.CHANNELS_SHEET);
  }
  if (chSh.getLastRow() === 0) {
    chSh.getRange(1, 1, 1, CHANNEL_HEADERS.length).setValues([CHANNEL_HEADERS]);
    chSh.getRange(1, 1, 1, CHANNEL_HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#0b3558')
      .setFontColor('#ffffff');
    chSh.getRange(2, 1, DEFAULT_CHANNELS.length, 3).setValues(DEFAULT_CHANNELS);
    chSh.setFrozenRows(1);
    chSh.setColumnWidth(1, 110);
    chSh.setColumnWidth(2, 160);
    chSh.setColumnWidth(3, 340);
  }

  return { postsSh, chSh };
}

function bustCache_() {
  try {
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get(CONFIG.CACHE_KEY + '_PARTS') || 0);
    const keys = [CONFIG.CACHE_KEY + '_PARTS'];
    for (let i = 0; i < Math.max(n, 6); i++) {
      keys.push(CONFIG.CACHE_KEY + '_' + i);
    }
    cache.removeAll(keys);
  } catch (e) {}
}

function getCachedData_() {
  const CHUNK_SIZE = 85000;
  try {
    const cache = CacheService.getScriptCache();
    const parts = Number(cache.get(CONFIG.CACHE_KEY + '_PARTS') || 0);
    if (parts > 0) {
      const keys = [];
      for (let i = 0; i < parts; i++) keys.push(CONFIG.CACHE_KEY + '_' + i);
      const map = cache.getAll(keys);
      let joined = '';
      let ok = true;
      for (let i = 0; i < parts; i++) {
        if (!map[keys[i]]) { ok = false; break; }
        joined += map[keys[i]];
      }
      if (ok && joined) return JSON.parse(joined);
    }
  } catch (e) {}

  const fresh = readAllData_();
  try {
    const s = JSON.stringify(fresh);
    const cache = CacheService.getScriptCache();
    const parts = Math.ceil(s.length / CHUNK_SIZE);
    if (parts <= 10) {
      const obj = {};
      obj[CONFIG.CACHE_KEY + '_PARTS'] = String(parts);
      for (let i = 0; i < parts; i++) {
        obj[CONFIG.CACHE_KEY + '_' + i] = s.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      }
      cache.putAll(obj, CONFIG.CACHE_TTL_SEC);
    }
  } catch (e) {}
  return fresh;
}

function readAllData_() {
  const { postsSh, chSh } = setupSheets();

  const posts = [];
  const pLast = postsSh.getLastRow();
  if (pLast > 1) {
    const vals = postsSh.getRange(2, 1, pLast - 1, POST_HEADERS.length).getValues();
    for (let i = 0; i < vals.length; i++) {
      const r = vals[i];
      const postUrl = cleanText_(r[2]);
      const platform = cleanText_(r[1]);
      if (!postUrl || !platform) continue;
      posts.push({
        dateIso: formatDateIso_(r[0]),
        platform: platform,
        postUrl: postUrl,
        title: cleanText_(r[3]) || `${platform} Post`,
        campaign: cleanText_(r[4]),
        mediaType: cleanText_(r[5]),
        caption: cleanText_(r[6]),
        imageUrl: cleanText_(r[7]),
        embedUrl: cleanText_(r[8]),
        dateSource: cleanText_(r[9]) || 'Google Sheet'
      });
    }
  }
  posts.sort((a, b) => (b.dateIso || '').localeCompare(a.dateIso || ''));

  const channels = {
    Instagram: { handle: '@abdm_dnhdd', profileUrl: 'https://www.instagram.com/abdm_dnhdd/' },
    X: { handle: '@abdm_dnhdd', profileUrl: 'https://x.com/abdm_dnhdd' },
    Facebook: { handle: 'Ayushman Dnhdd', profileUrl: 'https://www.facebook.com/profile.php?id=61551179023936' },
    LinkedIn: { handle: 'ABDM_DNH&DD', profileUrl: 'https://www.linkedin.com/company/abdm-dnh-dd/' }
  };
  const cLast = chSh.getLastRow();
  if (cLast > 1) {
    const cVals = chSh.getRange(2, 1, cLast - 1, 3).getValues();
    for (let i = 0; i < cVals.length; i++) {
      const pl = cleanText_(cVals[i][0]);
      if (!pl || !channels[pl]) continue;
      if (cleanText_(cVals[i][1])) channels[pl].handle = cleanText_(cVals[i][1]);
      if (cleanText_(cVals[i][2])) channels[pl].profileUrl = cleanText_(cVals[i][2]);
    }
  }

  return {
    ok: true,
    version: CONFIG.VERSION,
    lastUpdated: new Date().toISOString(),
    count: posts.length,
    posts: posts,
    channels: channels
  };
}

function writeAllPosts_(posts) {
  const { postsSh } = setupSheets();
  const rows = (Array.isArray(posts) ? posts : [])
    .filter(p => p && cleanText_(p.postUrl) && cleanText_(p.platform))
    .map(p => [
      formatDateIso_(p.dateIso || p.date),
      cleanText_(p.platform),
      cleanText_(p.postUrl),
      cleanText_(p.title),
      cleanText_(p.campaign),
      cleanText_(p.mediaType),
      cleanText_(p.caption),
      cleanText_(p.imageUrl),
      cleanText_(p.embedUrl),
      cleanText_(p.dateSource) || 'Google Sheet'
    ]);

  // Sort newest first
  rows.sort((a, b) => (b[0] || '').localeCompare(a[0] || ''));

  const lastRow = postsSh.getLastRow();
  postsSh.getRange(1, 1, 1, POST_HEADERS.length).setValues([POST_HEADERS]);
  if (lastRow > 1) {
    postsSh.getRange(2, 1, lastRow - 1, POST_HEADERS.length).clearContent();
  }
  if (rows.length > 0) {
    postsSh.getRange(2, 1, rows.length, POST_HEADERS.length).setValues(rows);
  }
  return rows.length;
}

function writeAllChannels_(channelsObj) {
  if (!channelsObj || typeof channelsObj !== 'object') return;
  const { chSh } = setupSheets();
  const order = ['Instagram', 'X', 'Facebook', 'LinkedIn'];
  const rows = order.map(pl => {
    const c = channelsObj[pl] || {};
    const def = DEFAULT_CHANNELS.find(d => d[0] === pl) || [pl, '', ''];
    return [pl, cleanText_(c.handle) || def[1], cleanText_(c.profileUrl) || def[2]];
  });
  chSh.getRange(1, 1, 1, 3).setValues([CHANNEL_HEADERS]);
  chSh.getRange(2, 1, rows.length, 3).setValues(rows);
}

function cleanLegacyLineBreaks() {
  const { postsSh } = setupSheets();
  const last = postsSh.getLastRow();
  if (last <= 1) return;
  const rng = postsSh.getRange(2, 1, last - 1, POST_HEADERS.length);
  const vals = rng.getValues();
  for (let i = 0; i < vals.length; i++) {
    for (let j = 0; j < vals[i].length; j++) {
      if (typeof vals[i][j] === 'string' && /_x000d_/i.test(vals[i][j])) {
        vals[i][j] = cleanText_(vals[i][j]);
      }
    }
  }
  rng.setValues(vals);
  bustCache_();
}

function doGet(e) {
  try {
    const action = String((e && e.parameter && e.parameter.action) || 'data').trim();
    if (action === 'ping') {
      const d = getCachedData_();
      return jsonOut_({ ok: true, version: CONFIG.VERSION, count: d.count, lastUpdated: d.lastUpdated });
    }
    if (action === 'data' || action === 'posts') {
      return jsonOut_(getCachedData_());
    }
    return jsonOut_({ ok: false, error: 'Unsupported GET action.' });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = String(body.action || '').trim();

    if (!isAuthorized_(body.adminKey)) {
      return jsonOut_({ ok: false, error: 'Unauthorized: Invalid Admin Secret Key.' });
    }

    if (action === 'sync_all') {
      const count = writeAllPosts_(body.posts || []);
      if (body.channels) writeAllChannels_(body.channels);
      bustCache_();
      return jsonOut_({ ok: true, count: count, lastUpdated: new Date().toISOString() });
    }

    if (action === 'save_channels') {
      writeAllChannels_(body.channels);
      bustCache_();
      return jsonOut_({ ok: true, lastUpdated: new Date().toISOString() });
    }

    if (action === 'ping') {
      const d = readAllData_();
      return jsonOut_({ ok: true, version: CONFIG.VERSION, count: d.count, lastUpdated: d.lastUpdated });
    }

    return jsonOut_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
