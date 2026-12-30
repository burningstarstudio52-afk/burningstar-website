// Automatic Mongolian → English translation for the admin.
// When the admin saves, every Mongolian text that changed gets a fresh "<key>_en" translation.
// Texts that did not change keep their existing English. Uses the free MyMemory API.
const CYR = /[\u0400-\u04FF]/;
const cache = new Map(); // Mongolian text (whole value or one line) -> English

const KEYS = ['title', 'description', 'tagline', 'genre', 'features', 'story', 'release', 'languages', 'requirements', 'milestones',
  'text', 'body', 'label', 'value', 'duties', 'heroKicker', 'heroTitle', 'heroSub', 'heroCta1', 'heroCta2', 'founded', 'based', 'team', 'about'];
const JOB_KEYS = ['type', 'location'];
const FORM_TYPES = new Set(['section', 'text', 'textarea', 'radio', 'checkbox', 'number', 'tel', 'email', 'location', 'images', 'date']);
const SKIP = new Set(['sizes', 'analytics', 'social', 'images', 'screenshots', 'packs', 'updatedAt']);

const isForm = (o) => typeof o.id === 'string' && FORM_TYPES.has(o.type) && 'label' in o;
const isJob = (o) => 'duties' in o || 'requirements' in o && 'open' in o;

function keysOf(o) {
  if (isForm(o)) return ['label', 'placeholder'];
  return isJob(o) ? [...KEYS, ...JOB_KEYS] : KEYS;
}
function walk(node, fn) {
  if (Array.isArray(node)) { node.forEach((x) => walk(x, fn)); return; }
  if (!node || typeof node !== 'object') return;
  fn(node);
  for (const [k, v] of Object.entries(node)) if (!SKIP.has(k) && v && typeof v === 'object') walk(v, fn);
}
const splitLines = (t) => String(t).split('\n');

// Remember the English that already exists for the current Mongolian, so unchanged text is not re-translated.
export function seed(root) {
  walk(root, (o) => {
    for (const k of keysOf(o)) {
      const mn = o[k], en = o[k + '_en'];
      if (typeof mn !== 'string' || typeof en !== 'string' || !mn.trim() || !en.trim()) continue;
      cache.set(mn.trim(), en);
      const a = splitLines(mn), b = splitLines(en);
      if (a.length === b.length) a.forEach((x, i) => { if (x.trim() && b[i].trim()) cache.set(x.trim(), b[i]); });
    }
    if (isForm(o) && typeof o.options === 'string') splitLines(o.options).forEach((ln) => { const [mn, en] = ln.split('|'); if (mn && en && mn.trim() && en.trim()) cache.set(mn.trim(), en.trim()); });
  });
}

const decode = (s) => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
let calls = 0;
async function mt(piece) {
  calls++;
  const u = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(piece) + '&langpair=mn|en&de=burningstarstudio52@gmail.com';
  const r = await fetch(u);
  const j = await r.json();
  const st = Number(j.responseStatus);
  if (st !== 200 || !j.responseData || !j.responseData.translatedText) throw new Error(j.responseDetails || 'translate ' + st);
  if (/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(j.responseData.translatedText)) throw new Error(j.responseData.translatedText.slice(0, 120));
  return decode(j.responseData.translatedText).trim();
}
// split a long line into pieces short enough for the API (≈ 450 bytes)
function chunks(s) {
  if (s.length <= 200) return [s];
  const parts = s.match(/[^.!?…]+[.!?…]*\s*/g) || [s];
  const out = []; let cur = '';
  for (const p of parts) {
    if ((cur + p).length > 200 && cur) { out.push(cur); cur = ''; }
    if (p.length > 200) { for (let i = 0; i < p.length; i += 200) out.push(p.slice(i, i + 200)); } else cur += p;
  }
  if (cur) out.push(cur);
  return out;
}
async function line(ln) {
  const t = ln.trim();
  if (!t || !CYR.test(t)) return ln;
  if (cache.has(t)) return cache.get(t);
  // keep "## " headings, "- " bullets and "date | event" separators
  const m = t.match(/^(##\s+|[-•]\s+)(.*)$/);
  if (m) { const r = m[1] + await line(m[2]); cache.set(t, r); return r; }
  if (t.includes(' | ')) { const segs = []; for (const s of t.split(' | ')) segs.push(await line(s)); const r = segs.join(' | '); cache.set(t, r); return r; }
  const outs = []; for (const c of chunks(t)) outs.push(await mt(c.trim()));
  const r = outs.join(' ').replace(/\s+/g, ' ').trim();
  cache.set(t, r); return r;
}
// the admin wrote this English by hand: keep it for this Mongolian text
export function remember(mn, en) { if (typeof mn === 'string' && mn.trim()) { if (en && String(en).trim()) cache.set(mn.trim(), en); else cache.delete(mn.trim()); } }
// translate again now, ignoring what was remembered
export async function retranslate(mn) { const t = String(mn || '').trim(); cache.delete(t); splitLines(t).forEach((x) => cache.delete(x.trim())); return translateText(mn); }
export async function translateText(text) {
  const t = String(text || '');
  if (!t.trim() || !CYR.test(t)) return t;
  if (cache.has(t.trim())) return cache.get(t.trim());
  const out = []; for (const ln of splitLines(t)) out.push(await line(ln));
  const r = out.join('\n'); cache.set(t.trim(), r); return r;
}

// Fill every "<key>_en" from its Mongolian. Returns { done, failed }.
export async function translateTree(root, onProgress) {
  const jobs = [];
  walk(root, (o) => {
    for (const k of keysOf(o)) if (typeof o[k] === 'string') jobs.push({ o, k });
    if (isForm(o) && typeof o.options === 'string') jobs.push({ o, k: 'options', opts: true });
  });
  let done = 0, failed = 0;
  for (const [i, j] of jobs.entries()) {
    try {
      if (j.opts) {
        const out = [];
        for (const ln of splitLines(j.o.options)) { const mn = ln.split('|')[0].trim(); if (!mn) continue; out.push(mn + ' | ' + await translateText(mn)); }
        j.o.options = out.join('\n');
      } else {
        const mn = j.o[j.k];
        if (!mn.trim()) delete j.o[j.k + '_en'];
        else j.o[j.k + '_en'] = await translateText(mn);
      }
      done++;
    } catch (e) {
      failed++;
      // a stale English text would be wrong; without it the site shows the Mongolian
      if (!j.opts && j.o[j.k + '_en'] !== undefined && !cache.has(String(j.o[j.k]).trim())) delete j.o[j.k + '_en'];
    }
    if (onProgress) onProgress(i + 1, jobs.length);
  }
  return { done, failed, calls };
}
