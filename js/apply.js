import { MN_PLACES } from './mongolia.js';

// Paper-style application form. Renders a job's `form` field list (or a default form) and submits to Firestore.

const T = {
  mn: {
    doc: 'АЖИЛД ОРОХ ӨРГӨДӨЛ', general: 'Ерөнхий анкет', position: 'Албан тушаал', date: 'Огноо', no: 'Маягт №',
    lang: 'Анкетын хэл', req: 'заавал бөглөнө', other: 'Бусад', otherPh: 'бичнэ үү…',
    attach: 'Зураг сонгох эсвэл энд чирж оруулах', attachHint: 'JPG, PNG · нэг зураг 15MB хүртэл', remove: 'Хасах',
    confirm: 'Дээрх мэдээлэл үнэн зөв болохыг баталж байна.', sign: 'Гарын үсэг (нэрээ бичнэ үү)',
    send: 'Анкет илгээх', sending: 'Илгээж байна…', back: '← Ажлын байр руу буцах',
    missing: 'Тэмдэглэсэн талбаруудыг бөглөнө үү.', tooMany: 'Хамгийн ихдээ {n} зураг.', fail: 'Илгээж чадсангүй. Дахин оролдоно уу.', offline: 'Анкет хүлээн авах систем түр ажиллахгүй байна. И-мэйлээр илгээнэ үү.',
    thanksT: 'Баярлалаа!', thanks: 'Таны анкетыг хүлээн авлаа. Бид удахгүй тантай холбогдоно.', again: 'Шинэ анкет бөглөх',
    name: 'Овог, нэр', email: 'И-мэйл', phone: 'Утас', portfolio: 'Портфолио / CV холбоос', about: 'Өөрийнхөө тухай товч бичнэ үү',
    personal: 'Хувийн мэдээлэл', aboutYou: 'Таны тухай', extra: 'Нэмэлт асуулт', notFound: 'Энэ ажлын байр хаагдсан байна.',
    region: 'Хот / Аймаг', district: 'Дүүрэг', soum: 'Сум', choose: '— Сонгоно уу —', detail: 'Дэлгэрэнгүй хаяг (хороо, баг, гудамж, байр)', aimagSuffix: 'аймаг', districtSuffix: 'дүүрэг', soumSuffix: 'сум',
  },
  en: {
    doc: 'JOB APPLICATION FORM', general: 'General application', position: 'Position', date: 'Date', no: 'Form No.',
    lang: 'Form language', req: 'required', other: 'Other', otherPh: 'please specify…',
    attach: 'Choose images or drop them here', attachHint: 'JPG, PNG · up to 15MB each', remove: 'Remove',
    confirm: 'I confirm that the information above is true and correct.', sign: 'Signature (type your name)',
    send: 'Submit application', sending: 'Sending…', back: '← Back to careers',
    missing: 'Please fill in the highlighted fields.', tooMany: 'Up to {n} images.', fail: 'Could not send. Please try again.', offline: 'Applications are temporarily unavailable. Please apply by email.',
    thanksT: 'Thank you!', thanks: 'We received your application and will get back to you soon.', again: 'Fill in another form',
    name: 'Full name', email: 'Email', phone: 'Phone', portfolio: 'Portfolio / CV link', about: 'Tell us briefly about yourself',
    personal: 'Personal information', aboutYou: 'About you', extra: 'Extra questions', notFound: 'This position is closed.',
    region: 'City / Province', district: 'District', soum: 'Soum', choose: '— Choose —', detail: 'Address details (khoroo, street, building)', aimagSuffix: 'Province', districtSuffix: 'District', soumSuffix: 'Soum',
  },
};
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v; else if (k.startsWith('on')) n[k] = v; else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null && x !== false));
  return n;
};
const L = (o, k, lang) => (lang === 'en' && o[k + '_en']) ? o[k + '_en'] : (o[k] || '');
const opts = (f) => String(f.options || '').split('\n').map((s) => s.trim()).filter(Boolean).map((s) => { const [mn, en] = s.split('|').map((x) => x.trim()); return { mn, en: en || mn }; });
const lines = (v) => String(v || '').split('\n').map((x) => x.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);

// Every job application asks "Та" (student / other), placed after name/age in the personal section.
const STATUS_FIELDS = [
  { id: 'status', type: 'radio', label: 'Та', label_en: 'You are', required: true, options: 'ЕБС-ийн ахлах ангийн сурагч | High school student\nОюутан | University student\nБусад | Other' },
  { id: 'status_other', type: 'text', label: 'Тодруулна уу', label_en: 'Please specify', dependsOn: 'status', dependsValue: 'Бусад' },
];
const ABOUT_FIELDS = [{"id": "s6", "type": "section", "label": "Өөрийн тухай", "label_en": "About you"}, {"id": "about_me", "type": "textarea", "label": "Өөрийнхөө тухай бичээрэй", "label_en": "Tell us about yourself", "placeholder": "Сонирхол, мөрөөдөл, яагаад манай багт нэгдэхийг хүсэж байгаа, бусад зүйл…", "placeholder_en": "Your interests, goals, why you want to join us, anything else…"}];
// question packs added later to the Digital 2D Artist form; each is added once, then the admin owns it
const PACKS = { 'd2d-birth-1': { after: 'age', fields: [{"id": "birthdate", "type": "date", "label": "Төрсөн он, сар, өдөр", "label_en": "Date of birth", "required": true}] },
  'd2d-color-1': { after: 'device', fields: [{"id": "own_device", "type": "radio", "label": "Танд өөрийн гэсэн зураг зурах төхөөрөмж байгаа юу?", "label_en": "Do you have your own drawing device?", "required": true, "options": "Тийм | Yes\nҮгүй | No"}] },
  'd2d-color-2': { after: 'software', fields: [{"id": "s_skill", "type": "section", "label": "Ур чадвар", "label_en": "Skills"}, {"id": "color_theory", "type": "radio", "label": "Та өнгөний онолын (Color Theory) мэдлэгээ хэрхэн үнэлэх вэ?", "label_en": "How would you rate your knowledge of color theory?", "required": true, "options": "Анхан шатны | Beginner\nДунд шатны | Intermediate\nАхисан шатны | Advanced\nМэргэжлийн түвшний | Professional"}, {"id": "color_harmony", "type": "textarea", "label": "Өнгөний зохицлыг бий болгохдоо та юуг хамгийн их анхаардаг вэ?", "label_en": "What do you pay the most attention to when creating color harmony?", "required": true}] } };
function applyPacks(list, job) {
  if (!job || job.id !== 'digital-2d-artist') return list;
  const done = job.packs || [];
  let out = list;
  for (const [k, pk] of Object.entries(PACKS)) {
    if (done.includes(k) || pk.fields.every((f) => out.some((x) => x.id === f.id))) continue;
    const add = pk.fields.filter((f) => !out.some((x) => x.id === f.id));
    const at = out.findIndex((x) => x.id === pk.after);
    out = at >= 0 ? [...out.slice(0, at + 1), ...add, ...out.slice(at + 1)] : [...out, ...add];
  }
  return out;
}
export const PACK_IDS = Object.keys(PACKS);
function withStatus(list0, job) {
  list0 = applyPacks(list0, job);
  const edited = !!(job && job.formEdited);
  if (!edited && job && job.id === 'digital-2d-artist' && !list0.some((f) => f.id === 'about_me')) list0 = [...list0, ...ABOUT_FIELDS];
  const list = list0.map((f) => {
    if (f.id === 'address' && f.type !== 'location') return { ...f, type: 'location' };
    if (f.id === 'gender' && f.options) return { ...f, options: String(f.options).split('\n').filter((o) => !/Хэлэхийг хүсэхгүй|Prefer not/i.test(o)).join('\n') };
    return f;
  });
  if (edited || list.some((f) => f.id === 'status')) return list;
  const out = [...list];
  let at = -1;
  ['age', 'name'].some((k) => { at = out.findIndex((f) => f.id === k); return at >= 0; });
  if (at < 0) at = out.findIndex((f) => f.type !== 'section') - 1;
  out.splice(at + 1, 0, ...STATUS_FIELDS);
  return out;
}

// the questions a job's form shows right now (used by the admin question editor)
export function effectiveForm(job) { return withStatus((job && Array.isArray(job.form) && job.form.length) ? job.form : defaultForm(job), job); }

export function defaultForm(job) {
  const f = [
    { id: 's1', type: 'section', label: T.mn.personal, label_en: T.en.personal },
    { id: 'name', type: 'text', label: T.mn.name, label_en: T.en.name, required: true },
    { id: 'email', type: 'email', label: T.mn.email, label_en: T.en.email, required: true, half: true },
    { id: 'phone', type: 'tel', label: T.mn.phone, label_en: T.en.phone, half: true },
    { id: 's2', type: 'section', label: T.mn.aboutYou, label_en: T.en.aboutYou },
    { id: 'portfolio', type: 'text', label: T.mn.portfolio, label_en: T.en.portfolio, placeholder: 'https://' },
    { id: 'about', type: 'textarea', label: T.mn.about, label_en: T.en.about, required: true },
  ];
  const qm = lines(job && job.questions), qe = lines(job && job.questions_en);
  if (qm.length) {
    f.push({ id: 's3', type: 'section', label: T.mn.extra, label_en: T.en.extra });
    qm.forEach((q, i) => f.push({ id: 'q' + i, type: 'textarea', label: q, label_en: qe[i] || q }));
  }
  return f;
}

async function compress(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.85, url = c.toDataURL('image/jpeg', q);
  while (url.length > 900000 && q > 0.4) { q -= 0.1; url = c.toDataURL('image/jpeg', q); }
  return url;
}

export function renderApplication(host, { job, jobKey, siteLang, FB, user, onBack, custom, preview }) {
  let lang = siteLang === 'en' ? 'en' : 'mn';
  const C = custom || null;
  const fields = C ? C.fields : withStatus((job && Array.isArray(job.form) && job.form.length) ? job.form : defaultForm(job), job);
  const state = {}; // id -> value (string | string[] | {list, other})
  const images = {}; // id -> [{name, url}]
  if (user) { state.name = user.displayName || ''; state.email = user.email || ''; }
  const today = new Date();
  const formNo = 'BS-' + String(today.getFullYear()).slice(2) + String(today.getMonth() + 1).padStart(2, '0') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();

  const visible = (f) => {
    if (!f.dependsOn) return true;
    const v = state[f.dependsOn];
    const want = String(f.dependsValue || '').trim();
    if (Array.isArray(v)) return v.includes(want);
    return v === want;
  };

  function draw(sent) {
    const t = T[lang];
    host.replaceChildren();
    const back = preview
      ? el('div', { class: 'preview-bar', role: 'note' }, el('b', {}, lang === 'en' ? 'Preview' : 'Урьдчилсан харагдац'), el('span', {}, lang === 'en' ? 'This is how applicants see the form. Nothing is sent from here. Changes not saved in the admin are shown too.' : 'Анкет бөглөх хүн яг ингэж харна. Эндээс юу ч илгээгдэхгүй. Админд хадгалаагүй засвар ч энд харагдана.'), el('button', { type: 'button', class: 'paper-btn ghost', onclick: () => window.close() }, lang === 'en' ? 'Close' : 'Хаах'))
      : el('a', { href: C ? C.back : '#/careers', class: 'paper-back' }, C ? C.backLabel[lang] : t.back);
    const sheet = el('div', { class: 'paper', lang });

    // header
    const dateStr = today.getFullYear() + '.' + String(today.getMonth() + 1).padStart(2, '0') + '.' + String(today.getDate()).padStart(2, '0');
    sheet.append(
      el('div', { class: 'paper-head' },
        el('img', { src: '/assets/logo.png', alt: '', class: 'paper-logo' }),
        el('div', { class: 'paper-org' }, el('strong', {}, 'BURNING STAR STUDIO'), el('span', {}, lang === 'mn' ? 'Монгол Улс · burningstarstudio52@gmail.com' : 'Mongolia · burningstarstudio52@gmail.com')),
        el('div', { class: 'paper-meta' }, el('span', {}, t.no + ' ', el('b', {}, formNo)), el('span', {}, t.date + ' ', el('b', {}, dateStr)))),
      el('h1', { class: 'paper-title' }, C ? C.title[lang] : t.doc),
      C ? (C.intro ? el('p', { class: 'paper-intro' }, C.intro[lang]) : '') : el('div', { class: 'paper-pos' }, el('span', {}, t.position + ':'), el('b', {}, job ? L(job, 'title', lang) : t.general)),
      C && C.before ? C.before(lang) : '',
      el('div', { class: 'paper-lang', role: 'group', 'aria-label': t.lang },
        el('span', {}, t.lang + ':'),
        ...['mn', 'en'].map((k) => el('button', { type: 'button', class: 'paper-tick', 'aria-pressed': String(lang === k), onclick: () => { lang = k; draw(false); } }, el('i', { 'aria-hidden': 'true' }, lang === k ? '✓' : ''), k === 'mn' ? 'Монгол' : 'English')))
    );

    if (sent) {
      sheet.append(el('div', { class: 'paper-done', role: 'status' }, el('div', { class: 'stamp' }, '✓ ' + (lang === 'mn' ? 'ХҮЛЭЭН АВЛАА' : 'RECEIVED')), el('h2', {}, t.thanksT), el('p', {}, C && C.thanks ? C.thanks[lang] : t.thanks),
        el('button', { type: 'button', class: 'paper-btn ghost', onclick: () => { for (const k in state) delete state[k]; for (const k in images) delete images[k]; draw(false); } }, C ? C.again[lang] : t.again)));
      host.append(back, sheet); return;
    }
    if (!C && job === null) { sheet.append(el('p', { class: 'paper-note' }, t.notFound)); host.append(back, sheet); return; }

    const form = el('form', { class: 'paper-form', novalidate: true });
    let sec = 0, grid = null;
    const flush = () => { if (grid && grid.childNodes.length) form.append(grid); grid = el('div', { class: 'paper-grid' }); };
    flush();

    fields.forEach((f) => {
      if (f.type === 'section') { flush(); form.append(el('h2', { class: 'paper-sec' }, el('span', {}, (ROMAN[sec++] || sec) + '.'), L(f, 'label', lang))); return; }
      if (!visible(f)) return;
      const id = 'f_' + f.id;
      const label = L(f, 'label', lang);
      const reqMark = f.required ? el('abbr', { title: t.req, class: 'req' }, '*') : null;
      const cls = 'pf ' + (f.half ? 'half ' : '') + (f.small ? 'small ' : '') + (f.type === 'date' ? 'date ' : '') + (['radio', 'checkbox', 'images', 'textarea'].includes(f.type) ? 'wide ' : '');
      const wrap = el('div', { class: cls, 'data-id': f.id });

      if (f.type === 'date') {
        // one field: year / month / day typed in (month 1–12, day 1–31)
        const now = new Date();
        const [y0, m0, d0] = String(state[f.id] || '').split('-');
        const parts = state[f.id + '__p'] = state[f.id + '__p'] || { y: y0 || '', m: m0 || '', d: d0 || '' };
        const isBirth = f.id === 'birthdate';
        const yTop = now.getFullYear() - (isBirth ? 5 : 0), yLow = isBirth ? 1940 : now.getFullYear() - 80;
        const box = (k, ph, len) => el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: String(len), placeholder: ph, value: parts[k], class: 'dpart d' + k, 'aria-label': ph });
        const iy = box('y', lang === 'en' ? 'Year' : 'Он', 4), im = box('m', lang === 'en' ? 'MM' : 'Сар', 2), idd = box('d', lang === 'en' ? 'DD' : 'Өдөр', 2);
        iy.id = id; im.id = id + '_m'; idd.id = id + '_d';
        const order = [iy, im, idd], keys = ['y', 'm', 'd'];
        const sync = () => {
          const y = +parts.y, m = +parts.m, d = +parts.d;
          const ok = parts.y.length === 4 && y >= yLow && y <= yTop && m >= 1 && m <= 12 && d >= 1 && d <= 31 && new Date(y, m - 1, d).getDate() === d;
          state[f.id] = ok ? parts.y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0') : '';
          // fill in the age from the birth date when the age is still empty
          if (isBirth && ok && !String(state.age || '').trim()) {
            let a = now.getFullYear() - y;
            if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) a--;
            const ageIn = host.querySelector('#f_age'); if (a > 0 && a < 120 && ageIn) { state.age = String(a); ageIn.value = String(a); }
          }
        };
        const limit = { m: 12, d: 31 };
        order.forEach((inp, i) => {
          const k = keys[i];
          inp.oninput = () => {
            let v = inp.value.replace(/\D/g, '');
            if (k !== 'y') {
              // never above 12 for the month, 31 for the day
              while (v && +v > limit[k]) v = v.slice(0, -1);
              if (v === '00') v = '0';
              // a first digit that can't start a two-digit value finishes the part
              if (v.length === 1 && +v > (k === 'm' ? 1 : 3)) v = '0' + v;
            }
            inp.value = v; parts[k] = v; sync();
            if (v.length === (k === 'y' ? 4 : 2) && order[i + 1]) { order[i + 1].focus(); order[i + 1].select(); }
          };
          inp.onkeydown = (e) => {
            if (e.key === 'Backspace' && !inp.value && order[i - 1]) { e.preventDefault(); order[i - 1].focus(); }
            if ((e.key === '/' || e.key === '.' || e.key === '-') && order[i + 1]) { e.preventDefault(); if (inp.value.length === 1 && k !== 'y') { inp.value = parts[k] = '0' + inp.value; sync(); } order[i + 1].focus(); }
          };
          inp.onblur = () => { if (k !== 'y' && inp.value.length === 1 && inp.value !== '0') { inp.value = parts[k] = '0' + inp.value; sync(); } };
        });
        wrap.append(el('label', { for: id }, label, reqMark), el('div', { class: 'dsel', onclick: (e) => { if (e.target.classList.contains('dsel')) (order.find((x) => !x.value) || idd).focus(); } }, iy, el('span', { class: 'dsep', 'aria-hidden': 'true' }, '/'), im, el('span', { class: 'dsep', 'aria-hidden': 'true' }, '/'), idd));
      } else if (['text', 'email', 'tel', 'number'].includes(f.type)) {
        const inp = el('input', { id, type: f.type, value: state[f.id] || '', placeholder: L(f, 'placeholder', lang) || null, autocomplete: { name: 'name', email: 'email', phone: 'tel', address: 'street-address' }[f.id] || null, min: f.type === 'number' ? '10' : null, max: f.type === 'number' ? '99' : null, inputmode: f.type === 'number' ? 'numeric' : null });
        inp.oninput = () => { state[f.id] = inp.value; };
        wrap.append(el('label', { for: id }, label, reqMark), inp);
      } else if (f.type === 'location') {
        const v = state[f.id] = state[f.id] || { region: '', sub: '', detail: '' };
        const isUB = v.region === 'ub';
        const aim = MN_PLACES.aimags.find((a) => a.mn === v.region);
        const sel1 = el('select', { id, class: 'pf-sel' }, el('option', { value: '' }, t.choose),
          el('option', { value: 'ub', selected: isUB || null }, lang === 'en' ? 'Ulaanbaatar' : 'Улаанбаатар хот'),
          el('optgroup', { label: lang === 'en' ? 'Provinces' : 'Аймгууд' }, ...MN_PLACES.aimags.map((a) => el('option', { value: a.mn, selected: v.region === a.mn || null }, lang === 'en' ? a.en : a.mn))));
        sel1.onchange = () => { v.region = sel1.value; v.sub = ''; draw(false); focusField(f.id); };
        const subs = isUB ? MN_PLACES.ub.districts.map((d) => [d.mn, lang === 'en' ? d.en : d.mn]) : aim ? aim.soums.map((x) => [x, x]) : [];
        const sel2 = el('select', { id: id + '_sub', class: 'pf-sel', disabled: subs.length ? null : '' }, el('option', { value: '' }, t.choose), ...subs.map(([val, lab]) => el('option', { value: val, selected: v.sub === val || null }, lab)));
        sel2.onchange = () => { v.sub = sel2.value; };
        const det = el('input', { type: 'text', id: id + '_det', value: v.detail || '', placeholder: t.detail, autocomplete: 'street-address' });
        det.oninput = () => { v.detail = det.value; };
        wrap.classList.add('wide');
        wrap.append(el('div', { class: 'lbl' }, label, reqMark),
          el('div', { class: 'loc' },
            el('label', { class: 'loc-part' }, el('span', {}, t.region), sel1),
            el('label', { class: 'loc-part' }, el('span', {}, isUB ? t.district : t.soum), sel2)),
          det);
      } else if (f.type === 'textarea') {
        const ta = el('textarea', { id, rows: '3', placeholder: L(f, 'placeholder', lang) || null }); ta.value = state[f.id] || '';
        ta.oninput = () => { state[f.id] = ta.value; };
        wrap.append(el('label', { for: id }, label, reqMark), ta);
      } else if (f.type === 'radio' || f.type === 'checkbox') {
        const multi = f.type === 'checkbox';
        const fs = el('fieldset', {}, el('legend', {}, label, reqMark));
        const row = el('div', { class: 'ticks' });
        const cur = state[f.id] || (multi ? [] : '');
        opts(f).forEach((o) => {
          const on = multi ? cur.includes(o.mn) : cur === o.mn;
          row.append(el('button', { type: 'button', class: 'paper-tick' + (multi ? ' sq' : ' rd'), 'aria-pressed': String(on), role: multi ? 'checkbox' : 'radio', 'aria-checked': String(on), onclick: () => {
            if (multi) { const s = new Set(state[f.id] || []); s.has(o.mn) ? s.delete(o.mn) : s.add(o.mn); state[f.id] = [...s]; }
            else state[f.id] = o.mn;
            draw(false); focusField(f.id);
          } }, el('i', { 'aria-hidden': 'true' }, on ? (multi ? '✓' : '●') : ''), lang === 'en' ? o.en : o.mn));
        });
        fs.append(row);
        if (f.other) {
          const oi = el('input', { type: 'text', 'aria-label': t.other, placeholder: t.otherPh, value: state[f.id + '__other'] || '' });
          oi.oninput = () => { state[f.id + '__other'] = oi.value; };
          fs.append(el('div', { class: 'other' }, el('span', {}, t.other + ':'), oi));
        }
        wrap.append(fs);
      } else if (f.type === 'images') {
        const max = +f.max || 6; const list = images[f.id] = images[f.id] || [];
        const input = el('input', { id, type: 'file', accept: 'image/*', multiple: true, class: 'sr' });
        const zone = el('label', { for: id, class: 'paper-drop' }, el('span', { class: 'clip', 'aria-hidden': 'true' }, '📎'), el('b', {}, t.attach), el('small', {}, t.attachHint));
        const thumbs = el('div', { class: 'thumbs' }, ...list.map((im, i) => el('figure', {}, el('img', { src: im.url, alt: im.name }), el('button', { type: 'button', onclick: () => { list.splice(i, 1); draw(false); focusField(f.id); } }, t.remove))));
        const msg = el('p', { class: 'paper-err', role: 'alert' });
        const add = async (files) => {
          const arr = [...files].filter((x) => x.type.startsWith('image/'));
          if (list.length + arr.length > max) msg.textContent = t.tooMany.replace('{n}', max);
          for (const x of arr.slice(0, max - list.length)) { try { list.push({ name: x.name.slice(0, 150), url: await compress(x) }); } catch (e) {} }
          draw(false); focusField(f.id);
        };
        input.onchange = () => add(input.files);
        zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('over'); };
        zone.ondragleave = () => zone.classList.remove('over');
        zone.ondrop = (e) => { e.preventDefault(); add(e.dataTransfer.files); };
        wrap.append(el('div', { class: 'lbl' }, label, reqMark, el('span', { class: 'count' }, ` (${list.length}/${max})`)), input, zone, thumbs, msg);
      }
      grid.append(wrap);
    });
    flush();

    // declaration
    if (!C || C.sign) form.append(el('div', { class: 'paper-sign' },
      el('button', { type: 'button', class: 'paper-tick sq', 'aria-pressed': String(!!state.__confirm), role: 'checkbox', 'aria-checked': String(!!state.__confirm), onclick: () => { state.__confirm = !state.__confirm; draw(false); focusField('__confirm'); }, 'data-id': '__confirm' }, el('i', { 'aria-hidden': 'true' }, state.__confirm ? '✓' : ''), t.confirm, el('abbr', { class: 'req', title: t.req }, '*'))));

    const err = el('p', { class: 'paper-err big', role: 'alert' });
    const btn = el('button', { type: 'submit', class: 'paper-btn' }, C ? C.send[lang] : t.send);
    form.append(el('div', { class: 'paper-foot' }, err, btn));

    form.onsubmit = async (e) => {
      e.preventDefault(); err.textContent = '';
      // validate
      const bad = [];
      fields.forEach((f) => {
        if (f.type === 'section' || !f.required || !visible(f)) return;
        const v = state[f.id];
        const empty = f.type === 'location' ? !(v && v.region && v.sub) : f.type === 'images' ? !(images[f.id] || []).length : f.type === 'checkbox' ? !((v || []).length || (state[f.id + '__other'] || '').trim()) : !String(v || '').trim();
        if (empty) bad.push(f.id);
        if (!empty && f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) bad.push(f.id);
      });
      if (!C || C.sign) { if (!state.__confirm) bad.push('__confirm'); }
      form.querySelectorAll('.invalid').forEach((n) => n.classList.remove('invalid'));
      if (bad.length) {
        bad.forEach((id) => { const n = form.querySelector(`[data-id="${id}"]`); if (n) n.classList.add('invalid'); });
        err.textContent = t.missing;
        const first = form.querySelector('.invalid'); if (first) { first.scrollIntoView({ block: 'center' }); const i = first.querySelector('input,textarea,button'); if (i) i.focus({ preventScroll: true }); }
        return;
      }
      if (preview) { err.className = 'paper-ok'; err.textContent = lang === 'en' ? '✓ Everything is filled in correctly. This is a preview, so nothing was sent.' : '✓ Бүх асуулт зөв бөглөгдлөө. Энэ бол урьдчилсан харагдац тул илгээгдээгүй.'; return; }
      if (!FB) { err.textContent = t.offline; return; }
      btn.disabled = true; btn.textContent = t.sending;
      // build answers in form language
      const answers = [];
      fields.forEach((f) => {
        if (f.type === 'section') { answers.push({ q: '§ ' + L(f, 'label', lang), a: '' }); return; }
        if (!visible(f) || f.type === 'images') return;
        let v = state[f.id];
        if (f.type === 'date') {
          v = v ? String(v).replace(/-/g, '.') : '';
        } else if (f.type === 'location') {
          const x = v || {};
          if (x.region === 'ub') v = (lang === 'en' ? 'Ulaanbaatar, ' : 'Улаанбаатар хот, ') + (lang === 'en' ? ((MN_PLACES.ub.districts.find((d) => d.mn === x.sub) || {}).en || x.sub) + ' ' + t.districtSuffix : x.sub + ' ' + t.districtSuffix);
          else if (x.region) { const a = MN_PLACES.aimags.find((q) => q.mn === x.region) || {}; v = (lang === 'en' ? (a.en || x.region) + ' ' + t.aimagSuffix : x.region + ' ' + t.aimagSuffix) + ', ' + x.sub + ' ' + t.soumSuffix; }
          else v = '';
          if (x.detail && x.detail.trim()) v += ', ' + x.detail.trim();
        } else if (f.type === 'radio' || f.type === 'checkbox') {
          const map = Object.fromEntries(opts(f).map((o) => [o.mn, lang === 'en' ? o.en : o.mn]));
          v = [].concat(v || []).map((x) => map[x] || x);
          const o = (state[f.id + '__other'] || '').trim(); if (o) v.push(t.other + ': ' + o);
          v = v.join(', ');
        }
        answers.push({ q: L(f, 'label', lang), a: String(v || '').slice(0, 4000) });
      });
      const files = Object.values(images).flat();
      try {
        if (C) { await C.submit({ lang, formNo, name: String(state.name || (user && (user.displayName || user.email)) || state.email || '—').slice(0, 120), email: String(state.email || '').slice(0, 200), answers }); draw(true); window.scrollTo(0, 0); return; }
        await FB.submitApplication({
          job: job ? L(job, 'title', 'mn') : T.mn.general, jobId: String(jobKey || 'general').slice(0, 80), lang, formNo,
          name: String(state.name || (user && (user.displayName || user.email)) || state.email || '—').slice(0, 120), email: String(state.email || '').slice(0, 200), answers,
        }, files);
        draw(true); window.scrollTo(0, 0);
      } catch (x) { console.error(x); err.textContent = t.fail; btn.disabled = false; btn.textContent = C ? C.send[lang] : t.send; }
    };

    sheet.append(form);
    host.append(back, sheet);
  }
  function focusField(id) { const n = host.querySelector(`[data-id="${id}"]`); if (!n) return; const b = n.matches('button') ? n : n.querySelector('button[aria-pressed="true"], input, button'); if (b) b.focus({ preventScroll: true }); }
  draw(false);
}
