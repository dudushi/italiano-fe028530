/* La mia vita in italiano: renders the daily pack (packs/YYYY-MM-DD.json) and keeps progress on the device. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const press = (b, on) => b.setAttribute('aria-pressed', on ? 'true' : 'false');
const isoToday = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

/* ---------- Dates ---------- */
const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addDays = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const dLabel = (k, o) => new Date(k + 'T12:00:00').toLocaleDateString('it-IT', o || {weekday: 'long', day: 'numeric', month: 'long'});
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Saved state ---------- */
// Everything lives on this device in localStorage['mvi']. Past days are kept forever in st.diary.
let st = {}; try { st = JSON.parse(localStorage.getItem('mvi') || '{}') || {}; } catch (e) {}
let saveOk = true;
const save = () => {
  syncDay();
  try { localStorage.setItem('mvi', JSON.stringify(st)); saveOk = true; $('#savewarn').hidden = true; return true; }
  catch (e) { saveOk = false; $('#savewarn').hidden = false; return false; }
};
const saved = (okMsg) => save() ? okMsg : 'Attenzione: NON salvato su questo dispositivo. Scarica un backup da Impostazioni.';
const def = (k, v) => { if (st[k] === undefined) st[k] = v; };
def('t', {}); def('notes', []); def('known', []); def('mine', []); def('lk', {}); def('likes', {}); def('gk', []);
def('pk', []); def('lx', []); def('missions', {}); def('mood', []); def('days', []);
def('diary', {}); def('b2', {}); def('drill', {}); def('unknown', []);
def('plans', [['Gio', 'Consegna del report di ricerca (capo nervoso, io calma)'], ['Sab', 'Festa a San Salvario, Kevin deve uscire dal letto'], ['Dom', 'Pranzo dalla mamma di Kevin']]);
def('me', ['UX researcher', 'Torino', 'Kevin', 'Palestra', 'Cucina', 'Feste', 'Musica', 'Cinema', 'Vinted', 'Conquistare il mondo']);
def('topics', ['La mia infanzia in Serbia', 'Ricette che voglio provare', 'Il film che ci ha fatto litigare']);
def('srcs', [['General Mix · Giulia Torelli', 'Newsletter', ''], ['Vintage Italian Fashion', 'Newsletter', ''], ['Il colore verde', 'Newsletter', ''], ['Violetta Rovetto', 'YouTube', ''], ['Altre/storie', 'Newsletter', ''], ['Il Post, Cultura', 'Sito', 'https://www.ilpost.it/cultura/']]);

/* One-time upgrades of older saved data (nothing is thrown away) */
(function migrate() {
  // v6 kept only 7 past days in st.hist: move them into the permanent diary
  (st.hist || []).forEach(h => {
    if (!h || !h.date || st.diary[h.date]) return;
    st.diary[h.date] = {checkin: h.checkin || '', journal: h.journal || '', jrv: !!h.journalSpoken, mood: h.mood || [], notes: h.notes || [],
      missions: h.missions || [], tasksDone: Object.keys(h.tasks || {}).filter(k => h.tasks[k] === 'done'), pending: !!(h.journal || h.checkin)};
  });
  delete st.hist;
  // Plans used to be ["Gio", text]: give each a real date (the next matching weekday)
  const WD = {dom: 0, lun: 1, mar: 2, mer: 3, gio: 4, ven: 5, sab: 6};
  st.plans = st.plans.map(p => {
    if (!Array.isArray(p)) return p;
    const today = iso(new Date()), w = WD[String(p[0]).toLowerCase().slice(0, 3)];
    let k = today;
    if (w !== undefined) { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() + (w - d.getDay() + 7) % 7); k = iso(d); }
    return {d: k, t: p[1]};
  });
  // New reading sources (added once; you can still remove them)
  if (!st.srcsV7) {
    [['Dazed', 'Sito', 'https://www.dazeddigital.com/'], ['i-D', 'Sito', 'https://i-d.co/'], ['The Face', 'Sito', 'https://theface.com/'],
     ['Highsnobiety', 'Sito', 'https://www.highsnobiety.com/'], ['Il Post', 'Sito', 'https://www.ilpost.it/'], ['Rivista Studio', 'Sito', 'https://www.rivistastudio.com/']]
      .forEach(s => { if (!st.srcs.some(x => x[0] === s[0])) st.srcs.push(s); });
    st.srcsV7 = true;
  }
})();

/* Today's entry is copied into the permanent diary on every save */
function syncDay() {
  if (!st.day) return;
  const done = Object.keys(st.t).filter(k => st.t[k] === 'done'), mis = Object.keys(st.missions).filter(k => st.missions[k]);
  const has = st.ci || st.jr || st.mood.length || st.notes.length || done.length || mis.length;
  const e = st.diary[st.day];
  if (!e && !has) return;
  const x = e || (st.diary[st.day] = {});
  if ((x.journal || '') !== (st.jr || '') || (x.checkin || '') !== (st.ci || '')) x.pending = true;
  Object.assign(x, {checkin: st.ci || '', journal: st.jr || '', jrv: !!st.jrv, mood: [...st.mood], notes: [...st.notes], missions: mis, tasksDone: done});
}
const TH = st.theme === undefined ? 'light' : st.theme;
if (TH) document.documentElement.dataset.theme = TH;

let tt;
function cheer(m) { const t = $('#toast'); t.textContent = ''; requestAnimationFrame(() => t.textContent = m); clearTimeout(tt); tt = setTimeout(() => t.textContent = '', 3200); }

/* ---------- Illustrations (flat fills; the pack names one of these) ---------- */
const V = 'viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"';
const IMG = {
bed:`<svg ${V}><rect width="300" height="180" fill="#d9c3ae"/><rect x="194" y="14" width="74" height="82" rx="3" fill="#f8ecd9"/><path d="M231 14v82M194 55h74" stroke="#c4a385" stroke-width="3"/><rect y="98" width="300" height="82" fill="#8a6a55"/><ellipse cx="86" cy="106" rx="58" ry="19" fill="#fbf7f2"/><circle cx="90" cy="94" r="19" fill="#4f372b"/><path d="M0 118c60-20 130-22 190-10s80 4 110-4v76H0z" fill="#efe5da"/><path d="M28 142c50-14 110-16 170-6M60 164c40-8 90-9 150-2" stroke="#d8c8b8" stroke-width="2" fill="none"/><text x="128" y="70" fill="#fff" font-family="Georgia,serif" font-size="20" font-style="italic">z z z</text></svg>`,
rack:`<svg ${V}><rect width="300" height="180" fill="#dcd0c2"/><rect y="150" width="300" height="30" fill="#b39c84"/><path d="M24 30h252M30 30v120M270 30v120" stroke="#3a322b" stroke-width="4" stroke-linecap="round"/><path d="M80 30v7M64 46l16-9 16 9M150 30v7M134 46l16-9 16 9M222 30v7M206 46l16-9 16 9" stroke="#3a322b" stroke-width="2.5" fill="none"/><path d="M60 46h40l11 100H49z" fill="#b8895a"/><path d="M80 46l-9 34 9 7 9-7z" fill="#93683f"/><path d="M80 88v56" stroke="#93683f" stroke-width="2"/><path d="M128 46h44l8 68h-60z" fill="#3c2b22"/><path d="M150 46v68" stroke="#24190f" stroke-width="2"/><path d="M210 46h24l6 30 18 66h-72l18-66z" fill="#a5544a"/></svg>`,
cinema:`<svg ${V}><rect width="300" height="180" fill="#1f1714"/><ellipse cx="150" cy="118" rx="150" ry="30" fill="#e5bd84" opacity=".14"/><rect x="38" y="16" width="224" height="96" rx="4" fill="#e9c48d"/><circle cx="118" cy="62" r="11" fill="#a97b4c"/><path d="M100 112c0-20 8-32 18-32s18 12 18 32z" fill="#a97b4c"/><circle cx="182" cy="58" r="12" fill="#8f6440"/><path d="M162 112c0-22 9-36 20-36s20 14 20 36z" fill="#8f6440"/><g fill="#0d0908"><rect y="138" width="300" height="42"/><circle cx="22" cy="136" r="13"/><circle cx="66" cy="134" r="14"/><circle cx="112" cy="137" r="12"/><circle cx="196" cy="135" r="13"/><circle cx="242" cy="136" r="14"/><circle cx="286" cy="134" r="12"/></g></svg>`,
night:`<svg ${V}><rect width="300" height="180" fill="#262b44"/><circle cx="252" cy="28" r="10" fill="#f3e5c0"/><rect y="58" width="300" height="60" fill="#3b3346"/><g fill="#e2a457"><path d="M14 118V90a18 18 0 0 1 36 0v28z"/><path d="M74 118V90a18 18 0 0 1 36 0v28z"/><path d="M134 118V90a18 18 0 0 1 36 0v28z"/><path d="M194 118V90a18 18 0 0 1 36 0v28z"/><path d="M254 118V90a18 18 0 0 1 36 0v28z"/></g><rect y="118" width="300" height="62" fill="#141728"/><g fill="#e2a457" opacity=".55"><rect x="22" y="128" width="20" height="3" rx="1.5"/><rect x="86" y="136" width="14" height="3" rx="1.5"/><rect x="140" y="128" width="24" height="3" rx="1.5"/><rect x="204" y="140" width="16" height="3" rx="1.5"/><rect x="260" y="130" width="22" height="3" rx="1.5"/></g></svg>`,
food:`<svg ${V}><rect width="300" height="180" fill="#e8d6c0"/><rect y="120" width="300" height="60" fill="#b88d63"/><ellipse cx="150" cy="118" rx="96" ry="30" fill="#fbf7f2"/><ellipse cx="150" cy="112" rx="70" ry="20" fill="#c8452f"/><path d="M110 108c20-10 60-10 80 0M118 116c20-6 50-6 66 0" stroke="#f0c36a" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="132" cy="104" r="5" fill="#5f8a3c"/><circle cx="168" cy="110" r="5" fill="#5f8a3c"/></svg>`,
gym:`<svg ${V}><rect width="300" height="180" fill="#cfd6d8"/><rect y="132" width="300" height="48" fill="#6d7778"/><rect x="60" y="80" width="180" height="10" rx="5" fill="#2c3133"/><rect x="40" y="58" width="22" height="54" rx="5" fill="#2c3133"/><rect x="238" y="58" width="22" height="54" rx="5" fill="#2c3133"/><rect x="22" y="66" width="18" height="38" rx="5" fill="#46504f"/><rect x="260" y="66" width="18" height="38" rx="5" fill="#46504f"/></svg>`,
music:`<svg ${V}><rect width="300" height="180" fill="#2f2440"/><circle cx="150" cy="92" r="62" fill="#151018"/><circle cx="150" cy="92" r="46" fill="none" stroke="#2c2433" stroke-width="2"/><circle cx="150" cy="92" r="18" fill="#d9a05b"/><circle cx="150" cy="92" r="3" fill="#151018"/><path d="M236 34v70" stroke="#e7d8c4" stroke-width="5" stroke-linecap="round"/><circle cx="226" cy="106" r="11" fill="#e7d8c4"/></svg>`,
art:`<svg ${V}><rect width="300" height="180" fill="#ece3d6"/><rect x="66" y="26" width="168" height="112" fill="#a3793f"/><rect x="78" y="38" width="144" height="88" fill="#f4ede2"/><circle cx="122" cy="72" r="16" fill="#c06a4d"/><path d="M78 126l48-36 30 22 26-18 40 32z" fill="#55705a"/><rect y="150" width="300" height="30" fill="#cbb89f"/></svg>`
};
const img = k => IMG[k] || '';

/* ---------- Text helpers for pack markup ---------- */
// *word* → <em>, [wrong>right] → <del>/<ins>, {text|n} → tappable word n
const em = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const corr = s => esc(s).replace(/\[([^\]>]*)&gt;([^\]]*)\]/g, '<del>$1</del> <ins>$2</ins>');
// [[text|b2-topic-id]] → a marked B2 structure (tap to see which one)
const b2btn = (txt, id) => `<button type="button" class="b2m" data-b2="${esc(id)}" aria-haspopup="dialog">${esc(txt)}</button>`;
const b2mark = s => String(s ?? '').split(/(\[\[[^|\]]+\|[\w-]+\]\])/).map((x, i) => { const m = i % 2 && x.match(/^\[\[([^|\]]+)\|([\w-]+)\]\]$/); return m ? b2btn(m[1], m[2]) : esc(x); }).join('');
const b2plain = s => String(s ?? '').replace(/\[\[([^|\]]+)\|[\w-]+\]\]/g, '$1');
// Article text: every word can be tapped (.tw); {text|n} = a word picked by the pack; [[text|id]] = a B2 structure
const isMine = w => st.mine.some(x => x[0].toLowerCase() === w.toLowerCase());
const plainWords = t => t.split(/(\p{L}+)/u).map((x, i) => i % 2 ? `<span class="tw${isMine(x) ? ' u' : ''}">${esc(x)}</span>` : esc(x)).join('');
const words = (s, list) => {
  let out = '', last = 0, m; const re = /\{([^|}]+)\|(\d+)\}|\[\[([^|\]]+)\|([\w-]+)\]\]/g;
  while ((m = re.exec(s))) {
    out += plainWords(s.slice(last, m.index)); last = re.lastIndex;
    if (m[3]) { out += b2btn(m[3], m[4]); continue; }
    const w = list[+m[2]];
    out += w ? `<button type="button" class="w${st.known.includes(w[0]) ? ' kn' : ''}" data-w="${m[2]}" aria-haspopup="dialog" aria-expanded="false">${esc(m[1])}</button>` : esc(m[1]);
  }
  return out + plainWords(s.slice(last));
};
const CK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
// Memory card. Fields that end in "h" are already-safe HTML.
function mcard(c) {
  return `<li class="card${c.img ? ' has-img' : ''}${c.cls ? ' ' + c.cls : ''}">${c.img ? `<div class="img">${img(c.img)}</div>` : ''}<div class="d"><span>${esc(c.d)}</span>${c.drh || ''}</div><h3>${c.href ? `<a class="t" href="${esc(c.href)}">${esc(c.title)}</a>` : esc(c.title)}</h3>${c.xh ? `<p class="x">${c.xh}</p>` : ''}<div class="ft"><span class="lab">${esc(c.lab)}</span>${c.acth || ''}</div></li>`;
}

/* ---------- Pack loading ---------- */
let P = null;
async function getJSON(url) { const r = await fetch(url, {cache: 'no-cache'}); if (!r.ok) throw new Error(r.status); return r.json(); }
async function loadPack() {
  let idx = null;
  try { idx = await getJSON('packs/index.json'); } catch (e) {}
  const today = isoToday();
  const list = idx ? (idx.packs || [idx.latest]).filter(d => d <= today).sort() : [];
  const want = list.length ? list[list.length - 1] : (idx && idx.latest) || st.lastPack;
  if (want) { try { return await getJSON(`packs/${want}.json`); } catch (e) {} }
  if (st.lastPack && st.lastPack !== want) { try { return await getJSON(`packs/${st.lastPack}.json`); } catch (e) {} }
  return null;
}
// A new calendar day: yesterday is already in st.diary, so only today's input fields are emptied.
function newDay(date) {
  if (st.day === date) return;
  if (st.day) {
    syncDay();
    st.t = {}; st.ci = ''; st.jr = ''; st.jrv = false; st.mood = []; st.notes = []; st.missions = {};
    // Article votes are kept for 14 days so the generator still sees them
    for (const k in st.likes) if ((st.likes[k].date || '') < addDays(date, -14)) delete st.likes[k];
  }
  st.day = date; save();
}
// Corrections from the morning pack are copied into the diary, so they stay after the pack changes
function applyCorrections() {
  const C = Object.assign({}, P.corrections || {});
  if (P.correction && !Object.keys(C).length) {
    // Old pack format: one correction for the latest journal written before the pack's date
    const k = Object.keys(st.diary).filter(d => d < P.date && st.diary[d].journal).sort().pop();
    if (k) C[k] = P.correction;
  }
  for (const k in C) {
    const e = st.diary[k]; if (!e || e.corrPack === P.date) continue;
    e.correction = C[k]; e.corrPack = P.date; e.pending = false;
  }
}
function dayData() {
  return {date: st.day, tasks: st.t, checkin: st.ci || '', journal: st.jr || '', journalSpoken: !!st.jrv, mood: st.mood, notes: st.notes, missions: Object.keys(st.missions).filter(k => st.missions[k])};
}

/* ---------- Oggi ---------- */
let short = false;
const tasksOf = () => P.tasks.filter(t => !short || t.imp);
function tcard(t) {
  const s = st.t[t.id] || '', n = esc(t.title);
  return mcard({img: t.img, d: t.min + ' min', title: t.title, href: '#' + t.link, xh: esc(t.desc), lab: t.cat,
    cls: (t.imp ? 'imp' : '') + (s === 'done' ? ' done' : s === 'skip' ? ' skipped' : ''),
    drh: s === 'done' ? '' : `<button type="button" class="skip" data-a="${s === 'skip' ? 'undo' : 'skip'}" data-id="${esc(t.id)}" aria-label="${s === 'skip' ? 'Riprendi' : 'Salta'}: ${n}">${s === 'skip' ? 'Riprendi' : 'Salta'}</button>`,
    acth: s === 'skip' ? '' : `<button type="button" class="chk" data-a="${s === 'done' ? 'undo' : 'done'}" data-id="${esc(t.id)}" aria-pressed="${s === 'done'}" aria-label="Fatto: ${n}">${CK}</button>`});
}
function group(title, sub, list) { return `<section class="group"><h2 tabindex="-1">${title}</h2>${sub ? `<p class="note">${sub}</p>` : ''}<ul class="cards">${list.map(tcard).join('')}</ul></section>`; }
function streak() {
  let n = 0; const d = new Date(st.day + 'T12:00:00');
  if (!st.days.includes(st.day)) d.setDate(d.getDate() - 1);
  for (;;) { const k = d.toISOString().slice(0, 10); if (!st.days.includes(k)) break; n++; d.setDate(d.getDate() - 1); }
  return n;
}
function tasks() {
  const L = tasksOf(), imp = L.filter(t => t.imp), rest = L.filter(t => !t.imp), open = L.filter(t => !st.t[t.id]);
  let h = '';
  if (!open.length) h += `<p class="allset">${short ? 'Le 3 importanti sono fatte. Il resto è un bonus.' : 'Per oggi hai finito tutto. A domani!'}</p>${short ? '<div class="row"><button type="button" class="btn" data-a="all">Mostra anche il resto</button></div>' : ''}`;
  if (imp.length) h += group('Se hai poco tempo, fai queste', 'Sono quelle che ti fanno migliorare di più questa settimana.', imp);
  if (rest.length) h += group('Il resto, se ti va', 'Fai quello che vuoi, salta il resto.', rest);
  $('#tasks').innerHTML = h;
  const sum = a => a.reduce((s, t) => s + t.min, 0);
  $('#mdone').textContent = sum(L.filter(t => st.t[t.id] === 'done')); $('#mtot').textContent = sum(L);
  $('#line').innerHTML = L.map(t => `<span class="${st.t[t.id] === 'done' ? 'd' : st.t[t.id] === 'skip' ? 's' : ''}" style="flex:${t.min}"></span>`).join('');
  $('#full').textContent = `Tutto, ${sum(P.tasks)} min`;
  $('#short').textContent = `Solo le ${P.tasks.filter(t => t.imp).length} importanti, ${sum(P.tasks.filter(t => t.imp))} min`;
  const s = streak(); $('.prog .meta').textContent = s ? (s === 1 ? '1 giorno di fila' : s + ' giorni di fila') : 'Inizia oggi la tua serie';
}
function setTask(id, v) {
  st.t[id] = v;
  if (v === 'done' && !st.days.includes(st.day)) { st.days.push(st.day); st.days = st.days.slice(-60); }
  save();
}
function setShort(v) { short = v; press($('#full'), !v); press($('#short'), v); tasks(); }
function initToday() {
  const d = new Date(P.date + 'T12:00:00');
  $('#today').textContent = P.dateLabel || d.toLocaleDateString('it-IT', {weekday: 'long', day: 'numeric', month: 'long'});
  const h = new Date().getHours(); $('.hi').textContent = h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  $('#lede').textContent = P.greeting?.lede || '';
  $('#notes').innerHTML = (P.greeting?.notes || []).map(n => `<li><a href="#${esc(n[1])}">${esc(n[0])}</a></li>`).join('');
  const old = P.date !== isoToday();
  $('#packinfo').textContent = old ? `Il pacchetto di oggi non è ancora arrivato: stai usando quello del ${d.toLocaleDateString('it-IT', {day: 'numeric', month: 'long'})}.` : '';
  $('#full').onclick = () => setShort(false); $('#short').onclick = () => setShort(true);
  if (st.time === '15' || st.time === '30') short = true;
  setShort(short);
  $('#tasks').addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'); if (!b) return; const id = b.dataset.id, a = b.dataset.a;
    if (a === 'all') { setShort(false); return; }
    const was = b.className; setTask(id, a === 'undo' ? '' : a); tasks();
    ($(`#tasks .${was}[data-id="${id}"]`) || $(`#tasks [data-id="${id}"]`))?.focus({preventScroll: true});
    if (a === 'done') {
      const imp = P.tasks.filter(t => t.imp);
      if (tasksOf().every(t => st.t[t.id])) cheer('Giornata finita! Brava, a domani.');
      else if (imp.every(t => st.t[t.id] === 'done') && imp.some(t => t.id === id)) cheer('Le 3 importanti sono fatte. Il resto è un bonus.');
      else cheer('Fatto! Avanti così.');
    } else if (a === 'skip') cheer('Saltata. Nessun problema.');
  });
  $('#comp').addEventListener('submit', e => {
    e.preventDefault(); const v = $('#cin').value.trim(); if (!v) return;
    st.notes.push(v); save(); learned(); $('#cin').value = ''; cheer('Grazie! Lo uso per il pacchetto di domani.');
  });
}
// Mark a task done from inside its page (lesson, check-in...)
function doneTask(link) { const t = P.tasks.find(t => t.link === link || t.id === link); if (t && st.t[t.id] !== 'done') { setTask(t.id, 'done'); tasks(); } }

/* ---------- Notizie ---------- */
let ai = 0, popFrom = null;
const artHref = j => '#notizie' + (j ? '/' + (j + 1) : '');
function showArt(i) {
  ai = i; const a = P.articles[i]; if (!a) return;
  $('#aimg').innerHTML = img(a.img); $('#aimg').hidden = !a.img;
  $('#atitle').textContent = a.title; $('#ameta').textContent = a.meta || (a.min + ' minuti');
  $('#awhy').innerHTML = a.why ? '<b>Perché te l\'ho scelto:</b> ' + esc(a.why) : '';
  $('#art').innerHTML = a.paragraphs.map(p => '<p>' + words(p, a.words) + '</p>').join('') +
    (a.url ? `<p class="note"><a href="${esc(a.url)}" target="_blank" rel="noopener">Leggi l'originale</a></p>` : '');
  const hasQ = a.quiz && a.quiz.length;
  $('#aextra').hidden = !hasQ && !a.tellKevin;
  $('#quiz').previousElementSibling.hidden = !hasQ; $('#quiz').innerHTML = '';
  if (hasQ) quiz($('#quiz'), a.quiz, 'retry');
  $('#atell').closest('.box').hidden = !a.tellKevin; $('#atell').textContent = a.tellKevin || '';
  $('#aothers').innerHTML = P.articles.map((x, j) => j === i ? '' : mcard({img: x.img, d: x.min + ' min', title: x.title, href: artHref(j), xh: esc(x.desc), lab: x.source})).join('');
  const lk = st.likes[a.title] || {};
  $$('[data-like]').forEach(b => press(b, lk.v !== undefined && String(lk.v) === b.dataset.like));
  $('#whyno').hidden = lk.v !== 0;
  $$('#tags .chip').forEach(b => press(b, (lk.tags || []).includes(b.textContent)));
  $('#whyother').value = lk.other || ''; $('#whyotherbox').hidden = !(lk.tags || []).includes('Altro…');
  $('#likemsg').textContent = 'Il tuo voto cambia le fonti e gli argomenti di domani.';
  $('#aswap').hidden = P.articles.length < 2; $('#aswapmsg').textContent = '';
}
// Sentence of a paragraph that contains the word, used as the example for saved words
function sentenceWith(w) {
  const a = P.articles[ai], txt = a.paragraphs.map(p => b2plain(p).replace(/\{([^|}]+)\|\d+\}/g, '$1')).join(' ');
  return (txt.split(/(?<=[.!?»])\s+/).find(s => new RegExp('(^|[^\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\p{L}]|$)', 'iu').test(s)) || '').trim();
}
function openPop(html, from) {
  const p = $('#pop'); if (popFrom && popFrom !== from) { popFrom.setAttribute('aria-expanded', 'false'); popFrom.classList.remove('on'); }
  popFrom = from; from.setAttribute('aria-expanded', 'true'); if (from.classList.contains('tw')) from.classList.add('on');
  p.innerHTML = html + '<button type="button" class="close" id="closew" aria-label="Chiudi">×</button>'; p.hidden = false;
  $('#closew').onclick = closePop; (p.querySelector('.btn') || $('#closew')).focus();
}
function wordPop(m) {
  const w = m.textContent, a = P.articles[ai], g = a.gloss || {}, low = w.toLowerCase();
  const gl = g[w] || g[low] || null, en = gl ? (Array.isArray(gl) ? gl[0] : gl) : '', note = gl && Array.isArray(gl) ? gl[1] || '' : '';
  const mine = isMine(w), q = encodeURIComponent(low);
  openPop(`<p class="pw" id="popw">${esc(w)}</p>${en ? `<p class="pd" lang="en">${esc(en)}</p>` : '<p class="pd note" style="margin:0">Non ho la traduzione offline: cercala qui sotto, e domani te la spiego nel pacchetto.</p>'}${note ? `<p class="it">${esc(note)}</p>` : ''}
    <p class="lk"><a href="https://www.wordreference.com/iten/${q}" target="_blank" rel="noopener">WordReference</a><a href="https://www.treccani.it/vocabolario/ricerca/${q}/" target="_blank" rel="noopener">Treccani</a></p>
    <div class="row" style="margin-bottom:0"><button type="button" class="btn p" id="unk"${mine ? ' disabled' : ''}>${mine ? 'Nelle tue parole ✓' : 'Non la conosco, salvala'}</button></div>`, m);
  $('#unk').onclick = () => {
    const ex = sentenceWith(w); st.mine.push([w, en, ex]); st.unknown.push({w, en, ex, art: a.title, date: isoToday()}); save(); mywords();
    $$('#art .tw').forEach(x => { if (x.textContent.toLowerCase() === low) x.classList.add('u'); });
    $('#unk').textContent = 'Nelle tue parole ✓'; $('#unk').disabled = true; cheer('Salvata: domani te la spiego e la ripassi.');
  };
}
// Reaching the end of an article counts as doing its task
function readArt() { if (cur !== 'notizie') return; const t = P.tasks.find(t => t.link === artHref(ai).slice(1)); if (t && !st.t[t.id]) { setTask(t.id, 'done'); tasks(); cheer('Articolo letto. Fatto!'); } }
function closePop() { const p = $('#pop'); if (p.hidden) return; p.hidden = true; if (popFrom) { popFrom.setAttribute('aria-expanded', 'false'); popFrom.classList.remove('on'); if (popFrom.focus && !popFrom.classList.contains('tw')) popFrom.focus({preventScroll: true}); popFrom = null; } }
function initNews() {
  $('#art').addEventListener('click', e => {
    const m = e.target.closest('.w, .tw'); if (!m) return;
    if (popFrom === m) { closePop(); return; }
    if (m.classList.contains('tw')) { wordPop(m); return; }
    const w = P.articles[ai].words[+m.dataset.w], added = isMine(w[0]);
    openPop(`<p class="pw" id="popw">${esc(w[0])}</p><p class="pd" lang="en">${esc(w[1])}</p><p class="it">«${esc(w[2])}»</p><div class="row" style="margin-bottom:0"><button type="button" class="btn p" id="addw"${added ? ' disabled' : ''}>${added ? 'Nelle tue parole ✓' : 'Aggiungi alle mie parole'}</button><button type="button" class="btn" id="knw">Lo sapevo già</button></div>`, m);
    $('#addw').onclick = () => { st.mine.push(w); save(); mywords(); $('#addw').textContent = 'Nelle tue parole ✓'; $('#addw').disabled = true; $('#knw').focus(); cheer('Aggiunta alle tue parole: la ripassi domani.'); };
    $('#knw').onclick = () => { if (!st.known.includes(w[0])) st.known.push(w[0]); save(); m.classList.add('kn'); closePop(); cheer('Segnata come già nota. Alzo un po\' il livello delle parole.'); };
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });
  document.addEventListener('click', e => { if (!$('#pop').hidden && !e.target.closest('#pop') && !e.target.closest('.w, .tw, .b2m, .b2c')) closePop(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(x => x.isIntersecting && readArt())).observe($('#likemsg'));
  const like = () => { const l = st.likes[P.articles[ai].title] ||= {}; l.date = isoToday(); l.source = P.articles[ai].source; l.url = P.articles[ai].url; return l; };
  // Swap to another of today's articles (the pack carries several)
  $('#aswap').onclick = () => {
    const n = P.articles.length, l = like(); l.swapped = true; if (l.v === undefined) l.v = 0; save();
    let j = (ai + 1) % n; for (let k = 0; k < n && st.likes[P.articles[j].title]?.swapped; k++) j = (j + 1) % n;
    location.hash = artHref(j); setTimeout(() => { $('#aswapmsg').textContent = 'Ok, ecco un altro pezzo. Domani meno come quello di prima.'; }, 50);
  };
  $('#whyother').addEventListener('input', () => { like().other = $('#whyother').value; save(); });
  $$('[data-like]').forEach(b => b.onclick = () => {
    const yes = b.dataset.like === '1', l = like(); l.v = yes ? 1 : 0; if (yes) l.tags = []; save();
    $$('[data-like]').forEach(x => press(x, x === b)); $('#whyno').hidden = yes;
    if (yes) $$('#tags .chip').forEach(x => press(x, false));
    $('#likemsg').textContent = yes ? 'Segnato! Domani più pezzi come questo.' : 'Ok, meno pezzi così. Se vuoi, dimmi perché.';
  });
  $('#tags').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; press(b, on);
    const l = like(); l.tags = (l.tags || []).filter(x => x !== b.textContent); if (on) l.tags.push(b.textContent); save();
    if (b.id === 'tagother') { $('#whyotherbox').hidden = !on; if (on) $('#whyother').focus(); }
  });
}

function quiz(el, Q, mode, onAnswer) {
  el.innerHTML = Q.map((q, i) => `<div class="qz" role="group" aria-labelledby="${el.id}q${i}"><p class="qh" id="${el.id}q${i}"><span>${i + 1}.</span><span>${esc(q[0])}</span></p><div class="opts">${q[1].map((o, j) => `<button type="button" data-q="${i}" data-o="${j}"><span class="l">${'abcd'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div><p class="r" id="${el.id}r${i}" aria-live="polite"></p></div>`).join('');
  el.onclick = e => {
    const b = e.target.closest('button[data-q]'); if (!b || b.disabled) return;
    const i = +b.dataset.q, q = Q[i], ok = +b.dataset.o === q[2], box = b.closest('.qz'), r = $('#' + el.id + 'r' + i), all = [...box.querySelectorAll('button')];
    if (onAnswer && !box.dataset.tried) { box.dataset.tried = '1'; onAnswer(i, ok); }
    if (ok) { b.classList.add('ok'); all.forEach(x => x.disabled = true); r.className = 'r okc'; r.textContent = 'Giusto! ' + (q[3] || ''); }
    else if (mode === 'retry') { b.classList.add('no'); b.disabled = true; r.className = 'r noc'; r.textContent = 'Non proprio, riprova.'; }
    else { b.classList.add('no'); all.forEach((x, j) => { x.disabled = true; if (j === q[2]) x.classList.add('ok'); }); r.className = 'r noc'; r.textContent = 'Non proprio. ' + (q[3] || ''); }
    if (el.id === 'drill' && [...el.querySelectorAll('.qz')].every(z => z.querySelector('button.ok'))) doneTask('er');
  };
}

/* ---------- Programma B2 (CILS Due / CELI 3) ---------- */
const B2G = ['Verbi e tempi', 'Pronomi e particelle', 'Struttura della frase'];
const B2 = [
  ['cong-pres', 0, 'Congiuntivo presente e passato', 'Penso che sia / che sia stato', 'Penso che Kevin sia ancora a letto.'],
  ['cong-imp', 0, 'Congiuntivo imperfetto e trapassato', 'Volevo che venisse / che fosse venuto', 'Speravo che il capo fosse di buon umore.'],
  ['cong-quando', 0, 'Quando serve il congiuntivo', 'Opinione, dubbio, desiderio, emozione', 'Mi dispiace che tu debba lavorare sabato.'],
  ['cong-cong', 0, 'Congiuntivo dopo benché, affinché, prima che…', 'Anche a meno che, purché, senza che', 'Benché fossi stanca, sono andata in palestra.'],
  ['cong-impers', 0, 'Congiuntivo dopo le espressioni impersonali', 'È necessario che, bisogna che, è meglio che', 'È meglio che tu ti alzi adesso.'],
  ['cong-rel', 0, 'Congiuntivo nelle frasi relative', 'Cerco qualcuno che sappia…', 'Cerco un collega che capisca il mio umorismo.'],
  ['concordanza', 0, 'Concordanza dei tempi', 'Credo che venga / credevo che venisse / che fosse venuto', 'Credevo che Kevin fosse già uscito.'],
  ['ipot-1', 0, 'Periodo ipotetico della realtà', 'Se piove, resto a casa', 'Se Kevin si alza presto, facciamo brunch.'],
  ['ipot-2', 0, 'Periodo ipotetico della possibilità', 'Se avessi tempo, farei…', 'Se avessi un giorno libero, andrei al mare.'],
  ['ipot-3', 0, 'Periodo ipotetico dell\'irrealtà', 'Se avessi saputo, avrei fatto…', 'Se avessi saputo della festa, sarei venuta.'],
  ['ipot-misto', 0, 'Periodo ipotetico misto', 'Se avessi studiato, ora saprei…', 'Se fossi andata a letto prima, ora non sarei così stanca.'],
  ['cond-pass', 0, 'Condizionale passato', 'Anche il futuro nel passato: disse che sarebbe venuto', 'Kevin ha detto che avrebbe cucinato lui.'],
  ['fut-ant', 0, 'Futuro anteriore', 'Anche per le supposizioni: sarà già partito', 'Avrà dimenticato le chiavi un\'altra volta.'],
  ['pass-rem', 0, 'Passato remoto (riconoscerlo)', 'Nei testi scritti: fu, ebbe, disse, nacque', 'Nel 1961 Mina cantò a Sanremo.'],
  ['trapass', 0, 'Trapassato prossimo', 'Con passato prossimo e imperfetto', 'Quando sono arrivata, Kevin aveva già mangiato tutto.'],
  ['gerundio', 0, 'Gerundio semplice e composto', 'Tornando a casa… / Avendo finito…', 'Avendo finito il report, sono uscita prima.'],
  ['part-ass', 0, 'Participio passato assoluto', 'Finito il lavoro, uscì', 'Finita la riunione, sono scappata in palestra.'],
  ['inf-pass', 0, 'Infinito passato', 'Dopo aver mangiato / dopo essere uscita', 'Dopo aver litigato, abbiamo ordinato una pizza.'],
  ['passivo', 0, 'Passivo con essere e venire', 'Il report viene letto da tutti', 'La riunione è stata spostata a venerdì.'],
  ['passivo-andare', 0, 'Andare + participio', 'Va fatto = deve essere fatto', 'Questo report va consegnato entro giovedì.'],
  ['si-pass', 0, 'Si passivante', 'Si vendono biciclette', 'Su Vinted si trovano cappotti incredibili.'],
  ['si-impers', 0, 'Si impersonale', 'Anche: ci si alza, si è stanchi', 'La domenica ci si alza tardi.'],
  ['indiretto', 0, 'Discorso indiretto', 'Cambiano tempi, pronomi e parole di tempo', 'Mi ha detto che il giorno dopo sarebbe venuto.'],
  ['imperativo', 0, 'Imperativo con pronomi e forma Lei', 'Dimmelo, me lo dica, si accomodi', 'Dammelo, dai! / Me lo dica pure.'],
  ['combinati', 1, 'Pronomi combinati', 'Glielo, me ne, ce li…', 'Gliel\'ho detto mille volte.'],
  ['ci-ne', 1, 'Ci e ne in tutti gli usi', 'Ci vado, ne ho tre, ci penso io', 'Ne ho comprati tre su Vinted.'],
  ['pronominali', 1, 'Verbi pronominali', 'Volerci, metterci, farcela, andarsene, prendersela', 'Non ce la faccio più con queste riunioni.'],
  ['relativi', 1, 'Pronomi relativi', 'Cui, il quale, chi, quello che', 'È l\'amica di cui ti ho parlato.'],
  ['il-cui', 1, 'Il cui (possessivo)', 'La ragazza il cui fratello…', 'Il collega il cui capo urla sempre.'],
  ['accordo-part', 1, 'Accordo del participio', 'Con i pronomi diretti e con ne', 'Le ho viste ieri. Ne ho mangiate tre.'],
  ['conn-conc', 2, 'Connettivi concessivi', 'Sebbene, nonostante, anche se', 'Nonostante piovesse, siamo uscite.'],
  ['conn-caus', 2, 'Connettivi causali e finali', 'Poiché, dato che, siccome, affinché, per', 'Siccome era tardi, abbiamo preso un taxi.'],
  ['conn-cons', 2, 'Connettivi consecutivi e condizionali', 'Così… che, tanto che, qualora, nel caso in cui', 'Ero così stanca che mi sono addormentata sul divano.'],
  ['comparativi', 2, 'Comparativi e superlativi', 'Migliore, ottimo, peggiore, pessimo; di o che', 'È più bello ballare che stare a casa.'],
  ['fare-inf', 2, 'Fare e lasciare + infinito', 'L\'ho fatto riparare, lasciami parlare', 'Mi sono fatta tagliare i capelli.'],
  ['indefiniti', 2, 'Qualunque, chiunque, dovunque', 'Con il congiuntivo', 'Chiunque tu sia, benvenuto alla festa.']
].map(([id, g, t, d, ex]) => ({id, g, t, d, ex}));
const B2by = id => B2.find(t => t.id === id);
const INT = [1, 2, 5, 12, 30, 60];
const b2rec = id => st.b2[id];
const b2status = id => { const r = b2rec(id); return !r ? 'todo' : (r.sure || r.lvl >= 3) ? 'sure' : 'doing'; };
const b2Due = () => B2.filter(t => b2rec(t.id) && b2rec(t.id).due <= isoToday()).sort((a, b) => b2rec(a.id).due < b2rec(b.id).due ? -1 : 1);
const b2chip = id => { const t = B2by(id); return t ? `<button type="button" class="b2c" data-b2="${esc(id)}" aria-haspopup="dialog">${esc(t.t)}</button>` : ''; };
function b2touch(id) { if (!B2by(id)) return null; const t = isoToday(); return st.b2[id] ||= {seen: t, last: t, due: addDays(t, 1), lvl: 0, r: 0, w: 0}; }
// One attempt at an exercise on a topic. When every exercise of the topic is answered today, schedule the next review.
function b2answer(id, ok, total) {
  const r = b2touch(id); if (!r) return; const t = isoToday();
  if (r.dayD !== t) { r.dayD = t; r.dayR = 0; r.dayW = 0; r.dayDone = false; }
  ok ? (r.r++, r.dayR++) : (r.w++, r.dayW++); r.last = t;
  if (!r.dayDone && r.dayR + r.dayW >= total) {
    r.dayDone = true; r.lvl = r.dayR / (r.dayR + r.dayW) >= .75 ? Math.min(r.lvl + 1, INT.length - 1) : Math.max(r.lvl - 1, 0);
    r.due = addDays(t, INT[r.lvl]);
  }
  save(); b2prog();
}
function setB2(id, s) {
  const t = isoToday();
  if (s === 'todo') delete st.b2[id];
  else { const r = b2touch(id);
    if (s === 'sure') { r.sure = true; r.lvl = Math.max(r.lvl, 3); r.due = addDays(t, INT[r.lvl]); }
    else { r.sure = false; r.lvl = Math.min(r.lvl, 2); if (r.due > addDays(t, 2)) r.due = addDays(t, 2); } }
  save(); b2prog();
}
function b2prog() {
  const seen = B2.filter(t => b2rec(t.id)).length, sure = B2.filter(t => b2status(t.id) === 'sure').length, due = b2Due().length;
  const h = `<p class="b2n"><b>${seen} / ${B2.length}</b> argomenti affrontati · <b>${sure}</b> sicuri${due ? ` · <b>${due}</b> da ripassare oggi` : ''}</p><div class="b2bar" aria-hidden="true"><i style="width:${sure / B2.length * 100}%"></i><i class="s" style="width:${(seen - sure) / B2.length * 100}%"></i></div>`;
  $('#gprog').innerHTML = h + '<p class="note" style="margin:8px 0 0"><a href="#programma">Apri il programma B2 completo</a></p>'; $('#pprog').innerHTML = h;
}
const fmtShort = k => dLabel(k, {day: 'numeric', month: 'short'});
function program() {
  b2prog(); const today = isoToday(), L = {todo: 'Da fare', doing: 'In corso', sure: 'Sicura'};
  $('#plist').innerHTML = B2G.map((g, gi) => `<h2>${g}</h2><ul class="b2list">${B2.filter(t => t.g === gi).map(t => {
    const r = b2rec(t.id), s = b2status(t.id);
    const when = r ? `Ultima volta: ${fmtShort(r.last)} · ${r.due <= today ? '<b>da ripassare oggi</b>' : 'torna il ' + fmtShort(r.due)}` : 'Non ancora affrontato';
    return `<li id="b2-${t.id}"><div><b>${esc(t.t)}</b><span class="meta">${esc(t.d)}</span><span class="serif ex1">${esc(t.ex)}</span><span class="note" style="display:block;margin:4px 0 0">${when}</span></div><div class="segc sm" role="group" aria-label="Stato: ${esc(t.t)}">${['todo', 'doing', 'sure'].map(k => `<button type="button" data-b2s="${k}" data-id="${t.id}" aria-pressed="${s === k}">${L[k]}</button>`).join('')}</div></li>`;
  }).join('')}</ul>`).join('');
}
function initProgram() {
  $('#plist').addEventListener('click', e => { const b = e.target.closest('[data-b2s]'); if (!b) return; setB2(b.dataset.id, b.dataset.b2s); program(); $(`[data-id="${b.dataset.id}"][data-b2s="${b.dataset.b2s}"]`)?.focus();
    cheer(b.dataset.b2s === 'sure' ? 'Segnata come sicura: torna più di rado, ma torna.' : b.dataset.b2s === 'doing' ? 'In corso: la ripassi presto.' : 'Rimessa tra le cose da fare.'); });
}
// Tap any marked structure (or topic chip) anywhere in the app to see what it is
function initB2Marks() {
  document.addEventListener('click', e => {
    const b = e.target.closest('.b2m, .b2c'); if (!b) return; const t = B2by(b.dataset.b2); if (!t) return;
    if (popFrom === b) { closePop(); return; }
    const L = {todo: 'Non ancora affrontato', doing: 'In corso', sure: 'Sicura'};
    openPop(`<p class="meta">Struttura B2 · ${B2G[t.g]}</p><p class="pw" id="popw">${esc(t.t)}</p><p class="pd">${esc(t.d)}</p><p class="it">«${esc(t.ex)}»</p><p class="note" style="margin:6px 0 0">${L[b2status(t.id)]}</p><div class="row" style="margin-bottom:0"><a class="btn p" href="#programma/${t.id}">Apri nel programma</a></div>`, b);
  });
}

/* ---------- Grammatica: theory and exercises that make you think ---------- */
const norm = s => String(s || '').toLowerCase().replace(/[’`´]/g, "'").replace(/[.!?;:,«»"“”()]/g, '').replace(/\s+/g, ' ').trim();
const noAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
function exHTML(x, k) {
  const head = `<p class="qh"><span>${esc(x.label || {coniuga: 'Coniuga', trasforma: 'Trasforma', scegli: 'Scegli', tocca: 'Tocca a te'}[x.type] || '')}</span><span>${b2mark(x.q)}</span></p>`;
  if (x.type === 'scegli') return `<div class="qz gx" data-k="${k}">${head}<div class="opts">${x.opts.map((o, j) => `<button type="button" data-o="${j}"><span class="l">${'abcd'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div><p class="r" aria-live="polite"></p></div>`;
  if (x.type === 'tocca') return `<div class="qz gx" data-k="${k}">${head}<div class="gxb"><textarea aria-label="La tua risposta" placeholder="Scrivi qui, con frasi tue…">${esc(x._saved || '')}</textarea><div class="row" style="margin:8px 0 0"><button type="button" class="btn p sm" data-a="send">Salva, correggi domattina</button></div></div><p class="r" aria-live="polite"></p></div>`;
  return `<div class="qz gx" data-k="${k}">${head}<div class="gxb"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="La tua risposta" placeholder="${x.type === 'trasforma' ? 'Riscrivi la frase…' : 'La forma giusta…'}"><div class="row" style="margin:8px 0 0"><button type="button" class="btn p sm" data-a="check">Controlla</button><button type="button" class="btn sm" data-a="show">Mostra soluzione</button></div></div><p class="r" aria-live="polite"></p></div>`;
}
// Render a set of exercises; onFirst(ok) is called once per exercise, at the first answer
function exercises(el, list, topic, onAll) {
  const seen = {};
  el.innerHTML = list.map((x, i) => exHTML(x, i)).join('');
  const total = list.filter(x => x.type !== 'tocca').length;
  const first = (i, ok) => { if (seen[i] !== undefined) return; seen[i] = ok; b2answer(list[i].b2 || topic, ok, total); if (Object.keys(seen).length >= total && onAll) onAll(); };
  el.onclick = e => {
    const box = e.target.closest('.gx'); if (!box) return; const i = +box.dataset.k, x = list[i], r = box.querySelector('.r');
    const o = e.target.closest('button[data-o]');
    if (o && !o.disabled) {
      const ok = +o.dataset.o === x.correct, all = [...box.querySelectorAll('button[data-o]')];
      all.forEach((b, j) => { b.disabled = true; if (j === x.correct) b.classList.add('ok'); }); if (!ok) o.classList.add('no');
      r.className = 'r ' + (ok ? 'okc' : 'noc'); r.textContent = (ok ? 'Giusto! ' : 'Non proprio. ') + (x.why || ''); first(i, ok); return;
    }
    const a = e.target.closest('button[data-a]'); if (!a) return;
    if (a.dataset.a === 'send') {
      const v = box.querySelector('textarea').value.trim(); if (!v) { r.className = 'r noc'; r.textContent = 'Scrivi prima qualcosa.'; return; }
      const d = st.diary[isoToday()] ||= {}; d.gram = (d.gram || []).filter(g => g.prompt !== x.q); d.gram.push({topic: x.b2 || topic, prompt: b2plain(x.q), text: v}); d.pending = true;
      b2touch(x.b2 || topic); r.className = 'r okc'; r.textContent = saved('Salvato nel diario di oggi: domattina trovi la correzione lì.'); return;
    }
    const inp = box.querySelector('input'), v = norm(inp.value), ans = (x.ans || []).map(norm);
    if (a.dataset.a === 'show') { r.className = 'r'; r.innerHTML = `Soluzione: <b>${esc((x.ans || [])[0] || '')}</b>${x.model ? `<br>${esc(x.model)}` : ''}${x.why ? `<br>${esc(x.why)}` : ''}`; first(i, false); return; }
    if (!v) { inp.focus(); return; }
    const ok = ans.includes(v), close = !ok && ans.map(noAcc).includes(noAcc(v));
    if (ok || close) { inp.disabled = true; box.querySelectorAll('button[data-a]').forEach(b => b.disabled = true); r.className = 'r okc'; r.textContent = (close ? 'Giusto, ma occhio agli accenti: ' + x.ans[ans.map(noAcc).indexOf(noAcc(v))] + '. ' : 'Giusto! ') + (x.why || ''); first(i, true); }
    else { r.className = 'r noc'; r.textContent = 'Non ancora. Rileggi la regola e riprova, oppure guarda la soluzione.'; first(i, false); }
  };
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.gx input')) e.target.closest('.gx').querySelector('[data-a="check"]').click(); });
}
function theory(G) {
  let h = '';
  (G.theory || []).forEach(t => { h += `<div class="box"><h3>${esc(t[0])}</h3><p class="serif th">${em(t[1])}</p></div>`; });
  if (G.forms && G.forms.rows) h += `<div class="box"><h3>${esc(G.forms.cap || 'Le forme')}</h3><div class="tbl"><table><thead><tr>${G.forms.head.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${G.forms.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  if ((G.traps || []).length) h += `<div class="box warm"><h3>Trappole</h3><ul class="why-list">${G.traps.map(t => `<li><span class="corr" style="font-size:18px;line-height:1.5"><del>${esc(t[0])}</del> <ins>${esc(t[1])}</ins></span><br>${esc(t[2] || '')}</li>`).join('')}</ul></div>`;
  return h;
}
function review() {
  const due = b2Due().filter(t => t.id !== P.grammar.b2), R = P.review || [];
  if (!due.length && !R.length) { $('#grev').innerHTML = '<p class="note">Niente da ripassare oggi. Gli argomenti che hai già fatto tornano da soli, sempre più di rado.</p>'; return; }
  const ids = [...new Set([...R.map(r => r.b2), ...due.map(t => t.id)])];
  $('#grev').innerHTML = ids.map(id => { const t = B2by(id); return t ? `<details class="rev"><summary><span>${esc(t.t)} <span class="meta" style="display:block;font-weight:400">${esc(t.d)}</span></span></summary><div id="rv-${id}"></div></details>` : ''; }).join('');
  ids.forEach(id => {
    const r = R.find(x => x.b2 === id), el = $('#rv-' + id); if (!el) return;
    if (r && (r.exercises || []).length) { const w = document.createElement('div'); el.append(w); if (r.why) el.insertAdjacentHTML('afterbegin', `<p class="note" style="margin:0">${esc(r.why)}</p>`); exercises(w, r.exercises, id); }
    else el.innerHTML = `<p class="note">Esempio: <span class="serif">${esc(B2by(id).ex)}</span>. Gli esercizi nuovi su questo arrivano nel pacchetto di domani. Intanto prova a usarlo nel diario di oggi.</p>`;
  });
}
function lessons() {
  const G = P.grammar;
  $('#lessons').innerHTML = (G.week || []).map(l => {
    const on = !!st.lk[l[0]];
    return mcard({d: l[1], title: l[2], xh: esc(l[3]), lab: on ? 'Già nota' : 'Lezione', cls: on ? 'done' : '',
      acth: `<button type="button" class="chk" data-lk="${esc(l[0])}" aria-pressed="${on}" aria-label="Lo sapevo già: ${esc(l[2])}">${CK}</button>`});
  }).join('') + (G.next ? mcard({d: 'Domani', title: G.next[0], xh: esc(G.next[1]), lab: 'In arrivo', cls: 'later'}) : '');
}
function initGrammar() {
  const G = P.grammar;
  $('#gtitle').textContent = G.title; $('#gmeta').textContent = G.meta || ''; $('#gwhy').textContent = G.why || '';
  // Where the explanation was checked (Crusca, Treccani...)
  const src = (G.sources || []).filter(s => /^https:\/\//.test(s[1] || ''));
  if (src.length) {
    const p = document.createElement('p'); p.className = 'meta'; p.id = 'gsrc';
    p.innerHTML = 'Verificata su: ' + src.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(', ');
    $('#gwhy').after(p);
  }
  $('#gparts').innerHTML = (G.parts || []).map((p, i) => {
    const k = G.id + ':' + i, on = st.gk.includes(k);
    return `<div class="box${on ? ' known' : ''}" data-gk="${esc(k)}"><div class="bh"><h3>${esc(p.h)} <span class="meta" lang="en">${esc(p.gloss)}</span></h3><button type="button" class="btn sm" aria-pressed="${on}">${on ? 'Segnata come nota' : 'Lo sapevo già'}</button></div><ul class="ex">${p.ex.map(x => `<li><span class="it">${b2mark(x[0])}</span>${x[1] ? `<span class="en" lang="en">${esc(x[1])}</span>` : ''}</li>`).join('')}</ul></div>`;
  }).join('');
  $('#gparts').addEventListener('click', e => {
    const b = e.target.closest('.bh button'); if (!b) return; const box = b.closest('.box'), k = box.dataset.gk, on = b.getAttribute('aria-pressed') !== 'true';
    press(b, on); box.classList.toggle('known', on); b.textContent = on ? 'Segnata come nota' : 'Lo sapevo già';
    st.gk = st.gk.filter(x => x !== k); if (on) st.gk.push(k); save();
  });
  $('#gknown').onclick = () => {
    (G.parts || []).forEach((_, i) => { const k = G.id + ':' + i; if (!st.gk.includes(k)) st.gk.push(k); });
    st.lk[G.id] = true; if (G.b2) setB2(G.b2, 'sure'); doneTask('grammatica'); save();
    $$('#gparts .box').forEach(b => { b.classList.add('known'); const x = b.querySelector('.bh button'); press(x, true); x.textContent = 'Segnata come nota'; });
    const r = G.b2 && b2rec(G.b2);
    $('#gknown').disabled = true; $('#gkmsg').textContent = 'Segnata come sicura. ' + (r ? `Non sparisce: torna il ${fmtShort(r.due)}, in un'altra forma.` : 'Domani te ne do una più avanzata.');
  };
  if (st.lk[G.id]) $('#gknown').disabled = true;
  if (G.b2 && B2by(G.b2)) $('#gtopic').innerHTML = 'Argomento del programma: ' + b2chip(G.b2);
  $('#gtheory').innerHTML = theory(G);
  $('#gparts').previousElementSibling.hidden = !(G.parts || []).length;
  const EX = G.exercises || [];
  $('#gexh').hidden = !EX.length;
  exercises($('#gex'), EX, G.b2, () => { doneTask('grammatica'); cheer('Esercizi finiti! Il prossimo ripasso lo fisso io.'); });
  $('#lessons').addEventListener('click', e => { const b = e.target.closest('[data-lk]'); if (!b) return; const k = b.dataset.lk; st.lk[k] = !st.lk[k]; save(); lessons(); $(`[data-lk="${k}"]`)?.focus(); });
  b2prog(); review(); lessons(); initProgram();
}

/* ---------- Kevin ---------- */
let ki = 0;
const phr = p => `<li><span class="it">${b2mark(p[0])}</span>${p[1] ? `<span class="en" lang="en">${esc(p[1])}</span>` : ''}</li>`;
function kv() { const k = P.kevin.prompts[ki]; $('#kq').innerHTML = b2mark(k.q); $('#kwhy').textContent = k.why || ''; $('#kph').innerHTML = k.phrases.map(phr).join(''); $('#kfu').innerHTML = k.followups.map(p => phr([p])).join(''); }
function topics() { $('#topics').innerHTML = st.topics.map((t, i) => `<span class="chip xchip"><button type="button" data-ti="${i}">${esc(t)}</button><button type="button" class="x" data-tx="${i}" aria-label="Togli ${esc(t)}">×</button></span>`).join(''); }
function initKevin() {
  $('#roast').innerHTML = (P.kevin.roast || []).map(phr).join('');
  $('#roast').closest('details').hidden = !(P.kevin.roast || []).length;
  $('#knext').onclick = () => { ki = (ki + 1) % P.kevin.prompts.length; kv(); };
  $('#topics').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tx) { st.topics.splice(+b.dataset.tx, 1); save(); topics(); return; }
    const t = st.topics[+b.dataset.ti]; $('#kq').textContent = 'Parla con Kevin di: ' + t + '.';
    $('#kwhy').textContent = 'Argomento aggiunto da te. Domani il pacchetto lo collega a quello che ti succede in settimana.';
    $('#kph').innerHTML = [['Ti ho mai raccontato di…?', 'Have I ever told you about…?'], ['La cosa che non sai di me è che…', 'The thing you don\'t know about me is…'], ['E tu, cosa ne pensi?', 'And you, what do you think?']].map(phr).join('');
    $('#kfu').innerHTML = ['Qual è il tuo ricordo più bello legato a questo?', 'Cosa cambieresti?', 'Lo facciamo insieme questo mese?'].map(p => phr([p])).join('');
    scrollTo({top: 0, behavior: 'smooth'}); $('#kq').focus({preventScroll: true});
  });
  $('#tform').addEventListener('submit', e => { e.preventDefault(); const v = $('#tnew').value.trim(); if (!v) return; st.topics.push(v); $('#tnew').value = ''; save(); topics(); cheer('Argomento aggiunto.'); });
  kv(); topics();
}

/* ---------- Ad alta voce ---------- */
let vi = 0, vt = null;
function vq() { const q = P.voice.questions[vi]; $('#vq').innerHTML = b2mark(q[0]); $('#vuse').textContent = q[1]; clearInterval(vt); $('#vt').textContent = '0:30'; $('#vgo').textContent = 'Avvia 30 secondi'; }
function initVoice() {
  const SH = P.voice.shadow, canSay = 'speechSynthesis' in window;
  $('#shadow').innerHTML = SH.map((s, i) => `<li><span class="it">${b2mark(s)}</span><span class="row" style="margin:0">${canSay ? `<button type="button" class="btn sm" data-say="${i}">Ascolta</button>` : ''}<button type="button" class="btn sm" data-rep aria-pressed="false">Ripetuta</button></span></li>`).join('');
  $('#shadow').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.say) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(b2plain(SH[+b.dataset.say])); u.lang = 'it-IT'; u.rate = .95; speechSynthesis.speak(u); } catch (err) { cheer('Audio non disponibile qui.'); } }
    else { const on = b.getAttribute('aria-pressed') !== 'true'; press(b, on); b.textContent = on ? 'Ripetuta ✓' : 'Ripetuta'; }
  });
  $('#vgo').onclick = () => {
    clearInterval(vt); let s = 30; $('#vgo').textContent = 'Ricomincia da capo'; $('#vt').textContent = '0:30';
    vt = setInterval(() => { s--; $('#vt').textContent = s > 0 ? '0:' + String(s).padStart(2, '0') : '0:00'; if (s <= 0) { clearInterval(vt); $('#vgo').textContent = 'Avvia 30 secondi'; doneTask('voce'); cheer('Tempo! Brava, hai parlato 30 secondi.'); } }, 1000);
  };
  $('#vnext').onclick = () => { vi = (vi + 1) % P.voice.questions.length; vq(); };
  vq();
}

/* ---------- Coraggio ---------- */
function initCourage() {
  $('#miss').innerHTML = P.missions.map((m, i) => { const on = !!st.missions[m[0]];
    return `<details${i ? '' : ' open'}><summary>${esc(m[0])}</summary><p>${esc(m[1])}</p><ul class="ex">${m[2].map(x => `<li><span class="it">${b2mark(x)}</span></li>`).join('')}</ul><div class="row" style="margin-bottom:0"><button type="button" class="btn sm" data-m="${esc(m[0])}" aria-pressed="${on}">${on ? 'Fatto ✓' : 'L\'ho fatto'}</button></div></details>`; }).join('');
  $('#miss').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true';
    press(b, on); b.textContent = on ? 'Fatto ✓' : 'L\'ho fatto'; st.missions[b.dataset.m] = on; save();
    if (on) { doneTask('coraggio'); cheer('Missione compiuta. Brava!'); }
  });
}

/* ---------- Diario ---------- */
/* ---------- Diario: cards, one page per day, calendar ---------- */
const firstLine = s => { s = String(s || '').trim().split(/\n|(?<=[.!?])\s/)[0]; return s.length > 70 ? s.slice(0, 68) + '…' : s; };
let diaryAll = false;
function diaryCards() {
  const today = isoToday(), ks = Object.keys(st.diary).filter(k => st.diary[k].journal || st.diary[k].checkin).sort().reverse();
  const list = diaryAll ? ks : ks.slice(0, 6);
  $('#dcards').innerHTML = ks.length ? list.map(k => {
    const e = st.diary[k], lab = k === today && !e.correction ? 'Oggi, in corso' : e.correction ? 'Corretto ✓' : e.journal ? 'In attesa di correzione' : 'Solo check-in';
    return mcard({d: cap(dLabel(k, {weekday: 'short', day: 'numeric', month: 'short'})), title: firstLine(e.journal) || firstLine(e.checkin), href: '#giorno/' + k,
      xh: esc((e.mood || []).join(' · ')), lab, cls: e.correction ? '' : 'pend'});
  }).join('') : '<li class="note" style="grid-column:1/-1">Ancora niente. Il tuo primo diario apparirà qui, con la correzione il mattino dopo.</li>';
  $('#dmore').hidden = ks.length <= 6; $('#dmore').textContent = diaryAll ? 'Mostra meno' : `Mostra tutti (${ks.length})`;
}
function showDay(k) {
  if (!/^\d{4}-\d\d-\d\d$/.test(k || '')) k = isoToday();
  const e = st.diary[k] || {}, C = e.correction, today = k === isoToday();
  $('#gdate').textContent = cap(dLabel(k));
  $('#gdmeta').textContent = (e.mood || []).join(' · ') || (today ? 'Oggi' : '');
  let h = '';
  if (e.checkin) h += `<div class="box"><h3>Check-in</h3><p class="serif dtext">${esc(e.checkin)}</p></div>`;
  if (e.journal) h += `<div class="box"><h3>Il tuo diario${e.jrv ? ' <span class="meta">(dettato a voce)</span>' : ''}</h3><p class="serif dtext">${esc(e.journal)}</p></div>`;
  if (!e.checkin && !e.journal) h += `<p class="note">Niente di scritto in questo giorno.${today ? ' <a href="#diario">Scrivi il diario di oggi</a>.' : ''}</p>`;
  if (C) {
    h += `<h2>Correzione</h2><div class="box"><p class="corr">${corr(C.text || '')}</p><ul class="why-list">${(C.why || []).map(w => `<li><b>${esc(w[0])}</b>: ${esc(w[1])}</li>`).join('')}</ul></div>`;
    if ((C.try || []).length) h += `<h2>Prova a dirlo così</h2><p class="note">Costruzioni B2 che potevi usare. Rileggile ad alta voce, poi riscrivi una frase qui sotto.</p><div class="box"><ul class="ex">${C.try.map(t => `<li><span class="it">${b2mark(t[0])}</span><span class="en">${esc(t[1] || '')}</span>${t[2] ? ` ${b2chip(t[2])}` : ''}</li>`).join('')}</ul></div>`;
    if ((C.gram || []).length) h += `<h2>I tuoi esercizi di grammatica</h2><div class="box"><ul class="ex">${C.gram.map(g => `<li><span class="corr" style="font-size:18px">${corr(g[0])}</span><span class="en">${esc(g[1] || '')}</span></li>`).join('')}</ul></div>`;
    if (C.rewrite) h += `<h2>La tua riscrittura, corretta</h2><div class="box"><p class="corr">${corr(C.rewrite)}</p></div>`;
  } else if (e.journal || e.checkin) {
    h += `<div class="box warm"><h3>Correzione in arrivo</h3><p style="margin:0">La trovi qui domattina. Prima di dormire: Impostazioni → «Copia i miei dati» e incollali nel progetto Claude.</p></div>`;
  }
  const G = (e.gram || []).filter(g => !(C && (C.gram || []).length));
  if (G.length) h += `<h2>Frasi scritte negli esercizi</h2><div class="box"><ul class="ex">${G.map(g => `<li><span class="it">${esc(g.text)}</span><span class="en">${esc(g.prompt || '')}</span></li>`).join('')}</ul><p class="note" style="margin:8px 0 0">La correzione arriva domattina.</p></div>`;
  if (e.journal) h += `<h2>Riscrivi</h2><label class="f" for="rwt">Riscrivi una o due frasi usando le costruzioni nuove</label><textarea id="rwt" data-day="${k}">${esc(e.rewrite || '')}</textarea><div class="row"><button type="button" class="btn p" id="rwsave">Salva riscrittura</button><span class="ok-msg" id="rwmsg" role="status" style="margin:0"></span></div>`;
  $('#gbody').innerHTML = h;
}
function initDayPage() {
  $('#gbody').addEventListener('click', e => {
    if (e.target.id !== 'rwsave') return; const t = $('#rwt'), k = t.dataset.day, v = t.value.trim(); if (!v) { $('#rwmsg').textContent = 'Scrivi prima una frase.'; return; }
    const x = st.diary[k]; x.rewrite = v; x.pending = true; $('#rwmsg').textContent = saved('Salvata. Te la correggo domattina.');
  });
}

let calOff = 0, calSel = '';
const plansOn = k => st.plans.map((p, i) => [p, i]).filter(([p]) => p.d === k);
function cal() {
  const today = isoToday(), b = new Date(today + 'T12:00:00'); b.setDate(1); b.setMonth(b.getMonth() + calOff);
  const y = b.getFullYear(), m = b.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
  $('#calm').textContent = cap(b.toLocaleDateString('it-IT', {month: 'long', year: 'numeric'}));
  let h = ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(x => `<span class="cw" aria-hidden="true">${x}</span>`).join('') + '<span></span>'.repeat(lead);
  for (let i = 1; i <= n; i++) {
    const k = iso(new Date(y, m, i, 12)), e = st.diary[k] || {}, pl = plansOn(k).length, wrote = !!(e.journal || e.checkin), did = (e.tasksDone || []).length || st.days.includes(k);
    const lab = [dLabel(k, {day: 'numeric', month: 'long'}), wrote && 'diario', did && 'attività fatte', pl && (pl === 1 ? '1 piano' : pl + ' piani')].filter(Boolean).join(', ');
    h += `<button type="button" class="cd${k === today ? ' td' : ''}${k < today ? ' past' : ''}" data-d="${k}" aria-pressed="${k === calSel}" aria-label="${esc(lab)}"><span>${i}</span><i aria-hidden="true">${wrote ? '<b class="dj"></b>' : ''}${did ? '<b class="dt"></b>' : ''}${pl ? '<b class="dp"></b>' : ''}</i></button>`;
  }
  $('#calg').innerHTML = h;
}
function dayPanel(k) {
  calSel = k; cal();
  const today = isoToday(), e = st.diary[k], pl = plansOn(k);
  let h = `<h3>${cap(dLabel(k))}</h3>`;
  if (k <= today) {
    if (e && (e.journal || e.checkin)) h += `<p class="serif" style="margin:8px 0">${esc(firstLine(e.journal) || firstLine(e.checkin))}</p><p class="meta">${(e.tasksDone || []).length} attività fatte${e.correction ? ' · corretto ✓' : ''}</p><div class="row"><a class="btn sm" href="#giorno/${k}">Apri il diario di questo giorno</a></div>`;
    else if (k < today) h += '<p class="note" style="margin:8px 0">Niente di scritto questo giorno.</p>';
  }
  h += `<ul class="plist">${pl.map(([p, i]) => `<li data-pi="${i}"><span>${esc(p.t)}</span><span class="row" style="margin:0"><button type="button" class="btn sm" data-pe="${i}">Modifica</button><button type="button" class="btn sm" data-px="${i}" aria-label="Togli: ${esc(p.t)}">Togli</button></span></li>`).join('')}</ul>`;
  h += `<form class="form" id="dpform"><input type="text" id="dpnew" placeholder="${k < today ? 'Cosa è successo? (es. cena da amici)' : 'es. aperitivo con i colleghi'}" aria-label="Nuovo piano per questo giorno"><button class="btn" type="submit">Aggiungi</button></form>`;
  $('#calday').innerHTML = h; $('#calday').hidden = false;
}
function initCal() {
  $('#calprev').onclick = () => { calOff--; cal(); };
  $('#calnext').onclick = () => { calOff++; cal(); };
  $('#caltoday').onclick = () => { calOff = 0; dayPanel(isoToday()); };
  $('#calg').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) dayPanel(b.dataset.d); });
  $('#calday').addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'dpform') { const v = $('#dpnew').value.trim(); if (!v) return; st.plans.push({d: calSel, t: v}); save(); dayPanel(calSel); cheer('Aggiunto al calendario.'); $('#dpnew').focus(); }
    if (e.target.matches('[data-pf]')) { const i = +e.target.dataset.pf, v = e.target.querySelector('input').value.trim(); if (v) st.plans[i].t = v; else st.plans.splice(i, 1); save(); dayPanel(calSel); }
  });
  $('#calday').addEventListener('click', e => {
    const x = e.target.closest('[data-px]'), ed = e.target.closest('[data-pe]');
    if (x) { st.plans.splice(+x.dataset.px, 1); save(); dayPanel(calSel); }
    if (ed) { const i = +ed.dataset.pe, li = ed.closest('li'); li.innerHTML = `<form class="form" data-pf="${i}" style="margin:0;width:100%"><input type="text" value="${esc(st.plans[i].t)}" aria-label="Modifica piano"><button class="btn sm p" type="submit">Salva</button></form>`; li.querySelector('input').focus(); }
  });
  cal(); dayPanel(isoToday());
}
// Suggest a grammar topic to use in today's diary (one that is due for review, or today's lesson)
function diaryHint() {
  const due = b2Due()[0] || (P.grammar.b2 && B2.find(t => t.id === P.grammar.b2));
  $('#jhint').innerHTML = due ? `Sfida di oggi: usa almeno una volta ${b2chip(due.id)} ${due.ex ? `(es. <span class="serif">${esc(due.ex)}</span>)` : ''}` : '';
}
function initDiary() {
  initCal(); initDayPage(); diaryHint();
  $('#dmore').onclick = () => { diaryAll = !diaryAll; diaryCards(); };
  $$('#mood button').forEach(b => press(b, st.mood.includes(b.textContent)));
  $('#mood').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; press(b, on);
    st.mood = st.mood.filter(x => x !== b.textContent); if (on) st.mood.push(b.textContent); save();
  });
  $('#ci').value = st.ci || ''; $('#jr').value = st.jr || '';
  $('#ci').addEventListener('input', () => { st.ci = $('#ci').value; save(); });
  $('#jr').addEventListener('input', () => { st.jr = $('#jr').value; save(); });
  $('#ci').addEventListener('change', diaryCards); $('#jr').addEventListener('change', diaryCards);
  $('#cisave').onclick = () => { const v = $('#ci').value.trim(); if (!v) { $('#cimsg').textContent = 'Scrivi prima una frase, anche corta.'; $('#ci').focus(); return; } st.ci = v; doneTask('ci'); $('#cimsg').textContent = saved('Check-in salvato. Lo uso per il pacchetto di domani.'); diaryCards(); cal(); };
  $('#jsave').onclick = () => { const v = $('#jr').value.trim(); if (!v) { $('#jmsg').textContent = 'Scrivi prima qualche frase.'; $('#jr').focus(); return; } st.jr = v; doneTask('jr'); $('#jmsg').textContent = saved('Diario salvato. Lo trovi in «Il mio diario»; la correzione arriva domattina.'); diaryCards(); cal(); };
  $('#jcopy').onclick = async () => {
    const v = $('#jr').value.trim(); if (!v) { $('#jmsg').textContent = 'Scrivi prima qualche frase.'; $('#jr').focus(); return; }
    st.jr = v; save(); doneTask('jr'); diaryCards();
    const txt = 'Sono una ragazza serba di 27 anni, livello B2 di italiano, vivo a Torino con il mio ragazzo italiano Kevin. Correggi il mio diario come farebbe un\'amica italiana: 1) riscrivi il testo corretto e naturale, mantenendo il mio stile; 2) spiega in breve ogni errore; 3) suggerisci 2 espressioni che un italiano userebbe al posto delle mie. Ecco il testo:\n\n' + v;
    copyText(txt, $('#jfall'), $('#jmsg'), 'Copiato per Claude. Ora incollalo nell\'app Claude.');
  };
  $('#story').innerHTML = (P.story || []).map(s => mcard({d: s[0], title: s[1], xh: em(s[2]), lab: s[3], img: s[4]})).join('');
  $('#story').previousElementSibling.hidden = $('#story').previousElementSibling.previousElementSibling.hidden = !(P.story || []).length;
  diaryCards();
  dictation();
}
/* Dictation: speech-to-text into the diary (nothing is recorded or stored as audio) */
function dictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, btn = $('#jmic'), ta = $('#jr'), live = $('#jlive');
  btn.hidden = false;
  let rec = null, base = '', useKeyboard = !SR;
  const label = t => { btn.querySelector('span').textContent = t; };
  const stop = () => { if (rec) rec.stop(); };
  // iPhone home-screen apps often lack (or block) web speech: use the keyboard's own mic instead
  const keyboard = () => {
    useKeyboard = true; st.jrv = true; save();
    ta.focus(); const n = ta.value.length; ta.setSelectionRange(n, n);
    live.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent)
      ? 'Tocca il microfono 🎤 in basso sulla tastiera e parla. Per l\'italiano usa la tastiera italiana (tasto 🌐).'
      : 'Tocca il microfono 🎤 sulla tastiera e parla in italiano.';
  };
  btn.onclick = () => {
    if (rec) return stop();
    if (useKeyboard) return keyboard();
    if (!navigator.onLine) return keyboard();
    rec = new SR(); rec.lang = 'it-IT'; rec.continuous = true; rec.interimResults = true;
    base = ta.value.replace(/\s+$/, '');
    rec.onresult = e => {
      let fin = '', mid = '';
      for (let i = 0; i < e.results.length; i++) (e.results[i].isFinal ? (fin += e.results[i][0].transcript) : (mid += e.results[i][0].transcript));
      let said = (fin + mid).trim();
      if (!base || /[.!?]$/.test(base)) said = said.charAt(0).toUpperCase() + said.slice(1);
      ta.value = base + (base && said ? ' ' : '') + said;
      st.jr = ta.value.trim(); st.jrv = true; save();
    };
    rec.onerror = e => {
      if (e.error === 'service-not-allowed' || e.error === 'audio-capture') { rec.onend = null; rec = null; press(btn, false); label('Detta a voce'); return keyboard(); }
      live.textContent = e.error === 'not-allowed' ? 'Il microfono è bloccato: permettilo nelle impostazioni, oppure usa il 🎤 della tastiera.'
        : e.error === 'network' ? 'Per dettare serve internet. Intanto puoi scrivere.'
        : e.error === 'no-speech' ? 'Non ti ho sentita. Riprova un po\' più vicina al telefono.' : 'La dettatura si è fermata. Riprova.';
    };
    rec.onend = () => { rec = null; press(btn, false); label('Detta a voce'); if (/^Ti ascolto/.test(live.textContent)) live.textContent = 'Fatto. Rileggi e correggi le parole capite male, poi salva.'; };
    try { rec.start(); } catch (err) { rec = null; return keyboard(); }
    press(btn, true); label('Ferma'); live.textContent = 'Ti ascolto… parla in italiano.';
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('hashchange', stop);
}
async function copyText(txt, fall, msg, okMsg) {
  try { await navigator.clipboard.writeText(txt); msg.textContent = okMsg; fall.hidden = true; }
  catch (e) { fall.value = txt; fall.hidden = false; fall.select(); msg.textContent = 'Non riesco a copiare in automatico qui: seleziona il testo sotto e copialo tu.'; }
}

/* ---------- Parole ---------- */
let D = [], di = 0, flip = false;
const bars = (el, rows, fmt) => { const max = Math.max(...rows.map(r => r[1]), 1); el.innerHTML = rows.map(r => `<li>${esc(r[0])}<span class="bar"><i style="width:${Math.round(r[1] / max * 100)}%"></i></span><b class="num">${fmt(r[1])}</b></li>`).join(''); };
function card() {
  if (!D.length) { $('#card').innerHTML = '<span class="lab">Finite!</span><span class="a">Le sapevi tutte.</span><span class="hint">Domani ne arrivano di nuove.</span>'; $('#grade').hidden = true; $('#dleft').textContent = 'Nessuna frase da ripassare'; return; }
  const d = D[di];
  $('#card').innerHTML = flip ? `<span class="lab">In italiano</span><span class="a">${esc(d[1])}</span><span class="hint">Dilla ad alta voce un'altra volta.</span>`
    : `<span class="lab">Come lo dici in italiano?</span><span class="q" lang="en">${esc(d[0])}</span><span class="hint">Tocca per vedere la risposta</span>`;
  $('#grade').hidden = !flip; const n = D.length - di; $('#dleft').textContent = n + (n === 1 ? ' frase da ripassare' : ' frasi da ripassare');
}
function mywords() {
  $('#mywords').innerHTML = st.mine.length ? st.mine.map((w, i) => `<span class="chip xchip"><span>${esc(w[0])} <span class="k" lang="en">${esc(w[1])}</span></span><button type="button" class="x" data-wx="${i}" aria-label="Togli ${esc(w[0])}">×</button></span>`).join('')
    : '<p class="note" style="margin:0">Ancora nessuna. Tocca una parola evidenziata in un articolo e premi «Aggiungi alle mie parole».</p>';
}
// Errors come back on a spaced schedule (per error type): wrong → tomorrow, right → 3, 7, 16, 35 days
const DINT = [1, 3, 7, 16, 35];
const drillKey = q => q[4] || q[0];
function drill(all) {
  const t = isoToday(), D = P.errors.drill || [];
  const due = all ? D : D.filter(q => { const r = st.drill[drillKey(q)]; return !r || r.due <= t || r.last === t; });
  if (!due.length) {
    const nx = D.map(q => st.drill[drillKey(q)]?.due).filter(Boolean).sort()[0];
    $('#drill').innerHTML = `<div class="box"><p style="margin:0 0 10px">Oggi niente esercizi sugli errori: li stai ricordando bene.${nx ? ` Il prossimo torna il ${fmtShort(nx)}.` : ''}</p><button type="button" class="btn sm" id="drillall">Falli comunque</button></div>`;
    $('#drillall').onclick = () => drill(true); return;
  }
  quiz($('#drill'), due, 'reveal', (i, ok) => {
    const r = st.drill[drillKey(due[i])] ||= {box: 0, r: 0, w: 0};
    if (r.last === t && !all) return; // first answer of the day counts
    r.last = t; r.box = ok ? Math.min(r.box + 1, DINT.length - 1) : 0; r.due = addDays(t, ok ? DINT[r.box] : 1); ok ? r.r++ : r.w++; save();
  });
  $('#drillnote').textContent = all ? 'Tutti gli esercizi di oggi, anche quelli non in scadenza.' : `${due.length} da ripassare oggi. Se sbagli torna domani, se indovini torna sempre più tardi.`;
}
function initWords() {
  bars($('#errbars'), P.errors.bars, n => n + '×');
  drill(false);
  D = P.phrases.filter(p => !st.pk.includes(p[1]));
  $('#card').onclick = () => { if (!D.length) return; flip = !flip; card(); if (flip) $('#grade [data-g="2"]').focus(); };
  $$('[data-g]').forEach(b => b.onclick = () => {
    di++; flip = false; $('#fkmsg').textContent = '';
    if (di >= D.length) { di = 0; doneTask('pr'); cheer('Ripasso finito. Ricomincio dall\'inizio.'); }
    card(); $('#card').focus();
  });
  $('#fknown').onclick = () => {
    if (!D.length) return; const k = D.splice(di, 1)[0]; st.pk.push(k[1]); save();
    if (di >= D.length) di = 0; flip = false; card(); $('#fkmsg').textContent = '«' + k[1] + '» tolta dal ripasso. Te ne darò di più difficili.';
  };
  $('#mywords').addEventListener('click', e => { const b = e.target.closest('[data-wx]'); if (!b) return; st.mine.splice(+b.dataset.wx, 1); save(); mywords(); });
  card(); mywords();
}

/* ---------- Impostazioni ---------- */
function me() { $('#me').innerHTML = st.me.map((t, i) => `<span class="chip xchip"><span>${esc(t)}</span><button type="button" class="x" data-mx="${i}" aria-label="Togli ${esc(t)}">×</button></span>`).join(''); }
function learnedList() { return [...(P.learned || []).filter(l => !st.lx.includes(l[1])), ...st.notes.map(n => ['oggi', n, 'nuovo, lo uso domani'])]; }
function learned() {
  $('#learned').innerHTML = learnedList().map(l => `<li><b>${esc(l[0])}</b><span>${esc(l[1])} <span class="src">${esc(l[2])}</span></span><button type="button" class="btn sm" data-lx="${esc(l[1])}" aria-label="Togli: ${esc(l[1])}">Togli</button></li>`).join('');
}
function kind(u) { u = u.toLowerCase(); if (/substack\.com|beehiiv|mailchimp|newsletter/.test(u)) return 'Newsletter'; if (/youtube\.com|youtu\.be/.test(u)) return 'YouTube'; if (/spotify\.com\/show|podcasts\.apple|podcast|\.rss|feed/.test(u)) return 'Podcast'; if (/instagram\.com|tiktok\.com|(^|\/\/|\.)x\.com|twitter\.com/.test(u)) return 'no'; if (/medium\.com|wordpress|blogspot|blog/.test(u)) return 'Blog'; return 'Sito'; }
function srcs() { $('#srcs').innerHTML = st.srcs.map((s, i) => `<span class="chip xchip"><span>${esc(s[0])} <span class="k">${esc(s[1])}</span></span><button type="button" class="x" data-sx="${i}" aria-label="Togli ${esc(s[0])}">×</button></span>`).join(''); }
function seg(id, val) { $$('#' + id + ' button').forEach(b => press(b, b.dataset.v === val)); }
const TM = {'15': '15 minuti', '30': '30 minuti', '60': 'un\'ora o più'};
function exportData() {
  syncDay(); const t = isoToday(), D = st.diary;
  const entry = k => ({date: k, checkin: D[k].checkin || '', journal: D[k].journal || '', journalSpoken: !!D[k].jrv, mood: D[k].mood || [], notes: D[k].notes || [],
    missions: D[k].missions || [], tasksDone: D[k].tasksDone || [], grammarWriting: D[k].gram || [], rewrite: D[k].rewrite || ''});
  const keys = Object.keys(D).sort().reverse();
  return {app: 'la-mia-vita-in-italiano', version: 7, exported: new Date().toISOString(), pack: P.date, today: dayData(),
    toCorrect: keys.filter(k => D[k].pending && (D[k].journal || D[k].checkin || (D[k].gram || []).length || D[k].rewrite)).map(entry),
    previousDays: keys.filter(k => k >= addDays(t, -14)).map(entry),
    articleVotes: st.likes,
    unknownWords: st.unknown.filter(u => u.date >= addDays(t, -14)),
    b2: {review: Object.fromEntries(Object.entries(st.b2).map(([k, r]) => [k, {seen: r.seen, last: r.last, due: r.due, level: r.lvl, right: r.r, wrong: r.w, sure: !!r.sure}])),
      dueToday: b2Due().map(x => x.id), notStarted: B2.filter(x => !st.b2[x.id]).map(x => x.id)},
    errorSchedule: st.drill,
    calendar: st.plans.filter(p => p.d >= addDays(t, -7)).sort((a, b) => a.d < b.d ? -1 : 1).map(p => ({date: p.d, text: p.t})),
    profile: {me: st.me, topics: st.topics, learnedRemoved: st.lx, sources: st.srcs, dailyTime: st.time || '60'},
    known: {words: st.known, phrases: st.pk, grammarParts: st.gk, lessons: Object.keys(st.lk).filter(k => st.lk[k])},
    savedWords: st.mine};
}
async function persistInfo() {
  const el = $('#persist'); let txt = '';
  try { if (navigator.storage && navigator.storage.persist) { const ok = (await navigator.storage.persisted()) || (await navigator.storage.persist()); txt = ok ? 'Memoria protetta: il browser non cancella i tuoi dati da solo.' : 'Il browser non ha concesso la memoria protetta: scarica un backup ogni tanto.'; } } catch (e) {}
  el.textContent = (saveOk ? 'Salvataggio attivo. ' : 'Il salvataggio NON funziona qui. ') + txt;
}
function backup() {
  syncDay();
  const blob = new Blob([JSON.stringify({app: 'la-mia-vita-in-italiano-backup', version: 7, saved: new Date().toISOString(), st}, null, 1)], {type: 'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `italiano-backup-${isoToday()}.json`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  st.lastBackup = isoToday(); save(); $('#bkmsg').textContent = 'Backup scaricato. Tienilo in File o su Drive.';
}
function restore(file) {
  const r = new FileReader();
  r.onload = () => {
    let b; try { b = JSON.parse(r.result); } catch (e) { $('#bkmsg').textContent = 'Questo file non è un backup valido.'; return; }
    if (!b || b.app !== 'la-mia-vita-in-italiano-backup' || !b.st) { $('#bkmsg').textContent = 'Questo file non è un backup dell\'app.'; return; }
    const n = Object.keys(b.st.diary || {}).length;
    if (!confirm(`Ripristinare il backup del ${new Date(b.saved).toLocaleDateString('it-IT')} (${n} giorni di diario)? Quello che c'è ora su questo dispositivo viene sostituito.`)) return;
    try { localStorage.setItem('mvi', JSON.stringify(b.st)); location.reload(); } catch (e) { $('#bkmsg').textContent = 'Non riesco a salvare qui: il browser blocca la memoria.'; }
  };
  r.readAsText(file);
}
function initSettings() {
  me(); learned(); srcs();
  bars($('#prefbars'), P.prefs || [], n => n + '%');
  $('#me').addEventListener('click', e => { const b = e.target.closest('[data-mx]'); if (!b) return; const t = st.me.splice(+b.dataset.mx, 1)[0]; save(); me(); cheer('«' + t + '» tolto. Non lo uso più nei pacchetti.'); });
  $('#meform').addEventListener('submit', e => { e.preventDefault(); const v = $('#menew').value.trim(); if (!v) return; st.me.push(v); $('#menew').value = ''; save(); me(); });
  $('#learned').addEventListener('click', e => {
    const b = e.target.closest('[data-lx]'); if (!b) return; const k = b.dataset.lx;
    if (st.notes.includes(k)) st.notes = st.notes.filter(n => n !== k); else st.lx.push(k);
    save(); learned(); cheer('Tolto. Non lo uso più.');
  });
  $('#srcs').addEventListener('click', e => { const b = e.target.closest('[data-sx]'); if (!b) return; st.srcs.splice(+b.dataset.sx, 1); save(); srcs(); });
  $('#sform').addEventListener('submit', e => {
    e.preventDefault(); const v = $('#sub').value.trim(); if (!v) return; const k = kind(v);
    if (k === 'no') { $('#smsg').textContent = 'Instagram, TikTok e X non hanno un feed leggibile: prova con il sito, il canale YouTube o la newsletter della stessa persona.'; return; }
    let n = v.replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
    if (k === 'YouTube') { const m = v.match(/@([\w.-]+)/); if (m) n = m[1]; } else if (k === 'Newsletter' && /substack\.com/.test(n)) n = n.split('.')[0]; else if (/spotify|apple/.test(n)) n = 'Nuovo podcast';
    st.srcs.push([n, k, v]); $('#sub').value = ''; save(); srcs(); $('#smsg').textContent = 'Fonte aggiunta. Da domani entra nel pacchetto; se non ti piace, la tolgo in base ai tuoi voti.';
  });
  seg('time', st.time || '60'); seg('theme', TH);
  $('#time').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.time = b.dataset.v; save(); seg('time', st.time); setShort(st.time !== '60'); $('#timemsg').textContent = 'Da domani il pacchetto dura circa ' + TM[st.time] + '.'; });
  $('#theme').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.theme = b.dataset.v; save(); seg('theme', st.theme); if (st.theme) document.documentElement.dataset.theme = st.theme; else delete document.documentElement.dataset.theme; });
  // Force-refresh the saved app (keeps progress: only the app files are re-downloaded)
  $('#upd').onclick = async () => {
    if (!navigator.onLine) { $('#ver').textContent = 'Serve internet per aggiornare.'; return; }
    $('#ver').textContent = 'Aggiorno…';
    try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
      for (const k of await caches.keys()) if (k !== 'mvi-packs') await caches.delete(k); } catch (e) {}
    location.reload();
  };
  $('#bkdown').onclick = backup;
  $('#bkfile').onchange = e => { const f = e.target.files[0]; if (f) restore(f); e.target.value = ''; };
  $('#export').onclick = () => copyText(JSON.stringify(exportData(), null, 1), $('#expfall'), $('#expmsg'), 'Copiato. Incollalo nel progetto Claude che prepara i pacchetti.');
}
async function offInfo() {
  const el = $('#offinfo');
  if (!('serviceWorker' in navigator)) { el.textContent = 'Questo browser non salva l\'app per l\'offline.'; return; }
  let n = 0; try { const c = await caches.open('mvi-packs'); n = (await c.keys()).filter(r => /\d{4}-\d\d-\d\d\.json$/.test(r.url)).length; } catch (e) {}
  el.textContent = `L'app è salvata sul telefono. Pacchetti disponibili offline: ${n || 1}. Ogni volta che apri l'app con internet scarica quello nuovo e tiene gli ultimi 7.`;
}

/* ---------- Routing ---------- */
const TAB = {grammatica: 'notizie', programma: 'notizie', coraggio: 'kevin', voce: 'kevin', impostazioni: 'oggi', giorno: 'diario'};
const WIDE = {programma: 'grammatica', giorno: 'diario'};
const wideMQ = matchMedia('(min-width:900px)');
let cur = '';
function markNav() { const tab = wideMQ.matches ? (WIDE[cur] || cur) : (TAB[cur] || cur); $$('#nav a').forEach(a => a.dataset.p === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); }
function route(e) {
  const [h, sub] = (location.hash || '#oggi').slice(1).split('/'); const p = document.getElementById('p-' + h) ? h : 'oggi'; cur = p;
  $$('.page').forEach(s => s.classList.toggle('on', s.id === 'p-' + p));
  if (p === 'notizie') showArt(Math.max(0, Math.min(P.articles.length - 1, (+sub || 1) - 1)));
  if (p === 'impostazioni') { offInfo(); persistInfo(); }
  if (p === 'giorno') showDay(sub);
  if (p === 'programma') program();
  if (p === 'diario') { diaryCards(); cal(); diaryHint(); }
  markNav(); closePop(); scrollTo(0, 0);
  if (p === 'programma' && sub) { const li = $('#b2-' + sub); if (li) { li.scrollIntoView({block: 'center'}); li.style.background = 'var(--hl)'; setTimeout(() => li.style.background = '', 2400); return; } }
  if (e) { const h1 = $('#p-' + p + ' h1'); h1 && h1.focus({preventScroll: true}); }
}
function net() { const o = $('#offline'); o.textContent = navigator.onLine ? 'Pronto anche offline' : 'Offline: usi il pacchetto salvato'; o.classList.toggle('off', !navigator.onLine); }

/* ---------- Start ---------- */
async function start() {
  net(); addEventListener('online', net); addEventListener('offline', net);
  // Check that this browser lets the app keep data, and ask it not to clear it
  try { localStorage.setItem('mvi_t', '1'); localStorage.removeItem('mvi_t'); } catch (e) { saveOk = false; $('#savewarn').hidden = false; }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // When a new version takes over, reload once so it shows right away (home-screen apps rarely reload by themselves)
    const hadSW = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
  }
  P = await loadPack();
  if (!P) {
    $('.page#p-oggi').classList.add('on');
    $('#lede').textContent = 'Non trovo il pacchetto di oggi. Apri l\'app una volta con internet, così lo scarico e poi funziona anche offline.';
    $('#tasks').innerHTML = '<div class="row"><button type="button" class="btn p" onclick="location.reload()">Riprova</button></div>';
    return;
  }
  st.lastPack = P.date; newDay(isoToday()); applyCorrections(); save();
  initToday(); initNews(); initGrammar(); initKevin(); initVoice(); initCourage(); initDiary(); initWords(); initSettings(); initB2Marks();
  addEventListener('hashchange', route); wideMQ.addEventListener('change', markNav); route();
}
start();
})();
