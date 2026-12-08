/* La mia vita in italiano: renders the daily pack (packs/YYYY-MM-DD.json) and keeps progress on the device. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const press = (b, on) => b.setAttribute('aria-pressed', on ? 'true' : 'false');
const isoToday = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

/* ---------- Saved state ---------- */
let st = {}; try { st = JSON.parse(localStorage.getItem('mvi') || '{}'); } catch (e) {}
const save = () => { try { localStorage.setItem('mvi', JSON.stringify(st)); } catch (e) {} };
const def = (k, v) => { if (st[k] === undefined) st[k] = v; };
def('t', {}); def('notes', []); def('known', []); def('mine', []); def('lk', {}); def('likes', {}); def('gk', []);
def('pk', []); def('lx', []); def('missions', {}); def('mood', []); def('hist', []); def('days', []);
def('plans', [['Gio', 'Consegna del report di ricerca (capo nervoso, io calma)'], ['Sab', 'Festa a San Salvario, Kevin deve uscire dal letto'], ['Dom', 'Pranzo dalla mamma di Kevin']]);
def('me', ['UX researcher', 'Torino', 'Kevin', 'Palestra', 'Cucina', 'Feste', 'Musica', 'Cinema', 'Vinted', 'Conquistare il mondo']);
def('topics', ['La mia infanzia in Serbia', 'Ricette che voglio provare', 'Il film che ci ha fatto litigare']);
def('srcs', [['General Mix · Giulia Torelli', 'Newsletter', ''], ['Vintage Italian Fashion', 'Newsletter', ''], ['Il colore verde', 'Newsletter', ''], ['Violetta Rovetto', 'YouTube', ''], ['Altre/storie', 'Newsletter', ''], ['Il Post, Cultura', 'Sito', 'https://www.ilpost.it/cultura/']]);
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
const words = (s, list) => esc(s).replace(/\{([^|}]+)\|(\d+)\}/g, (_, txt, n) => {
  const w = list[+n]; if (!w) return txt;
  return `<button type="button" class="w${st.known.includes(w[0]) ? ' kn' : ''}" data-w="${n}" aria-haspopup="dialog" aria-expanded="false">${txt}</button>`;
});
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
// A new pack starts a new day: keep yesterday's answers for the export, then clear the daily ones.
function newDay(date) {
  if (st.day === date) return;
  if (st.day) {
    st.hist.unshift(dayData()); st.hist = st.hist.slice(0, 7);
    st.t = {}; st.ci = ''; st.jr = ''; st.jrv = false; st.mood = []; st.likes = {}; st.notes = []; st.missions = {};
  }
  st.day = date; save();
}
function dayData() {
  return {date: st.day, tasks: st.t, checkin: st.ci || '', journal: st.jr || '', journalSpoken: !!st.jrv, mood: st.mood, notes: st.notes, likes: st.likes, missions: Object.keys(st.missions).filter(k => st.missions[k])};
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
  $('#likemsg').textContent = 'Il tuo voto cambia le fonti e gli argomenti di domani.';
}
// Reaching the end of an article counts as doing its task
function readArt() { if (cur !== 'notizie') return; const t = P.tasks.find(t => t.link === artHref(ai).slice(1)); if (t && !st.t[t.id]) { setTask(t.id, 'done'); tasks(); cheer('Articolo letto. Fatto!'); } }
function closePop() { const p = $('#pop'); if (p.hidden) return; p.hidden = true; if (popFrom) { popFrom.setAttribute('aria-expanded', 'false'); popFrom.focus({preventScroll: true}); popFrom = null; } }
function initNews() {
  $('#art').addEventListener('click', e => {
    const m = e.target.closest('.w'); if (!m) return;
    if (popFrom === m) { closePop(); return; }
    if (popFrom) popFrom.setAttribute('aria-expanded', 'false');
    const w = P.articles[ai].words[+m.dataset.w], p = $('#pop'), added = st.mine.some(x => x[0] === w[0]); popFrom = m; m.setAttribute('aria-expanded', 'true');
    p.innerHTML = `<p class="pw" id="popw">${esc(w[0])}</p><p class="pd" lang="en">${esc(w[1])}</p><p class="it">«${esc(w[2])}»</p><div class="row" style="margin-bottom:0"><button type="button" class="btn p" id="addw"${added ? ' disabled' : ''}>${added ? 'Nelle tue parole ✓' : 'Aggiungi alle mie parole'}</button><button type="button" class="btn" id="knw">Lo sapevo già</button></div><button type="button" class="close" id="closew" aria-label="Chiudi">×</button>`;
    p.hidden = false; $('#addw').focus();
    $('#addw').onclick = () => { st.mine.push(w); save(); mywords(); $('#addw').textContent = 'Nelle tue parole ✓'; $('#addw').disabled = true; $('#knw').focus(); cheer('Aggiunta alle tue parole: la ripassi domani.'); };
    $('#knw').onclick = () => { if (!st.known.includes(w[0])) st.known.push(w[0]); save(); m.classList.add('kn'); closePop(); cheer('Segnata come già nota. Alzo un po\' il livello delle parole.'); };
    $('#closew').onclick = closePop;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });
  document.addEventListener('click', e => { if (!$('#pop').hidden && !e.target.closest('#pop') && !e.target.closest('.w')) closePop(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(x => x.isIntersecting && readArt())).observe($('#likemsg'));
  const like = () => st.likes[P.articles[ai].title] ||= {};
  $$('[data-like]').forEach(b => b.onclick = () => {
    const yes = b.dataset.like === '1', l = like(); l.v = yes ? 1 : 0; if (yes) l.tags = []; save();
    $$('[data-like]').forEach(x => press(x, x === b)); $('#whyno').hidden = yes;
    if (yes) $$('#tags .chip').forEach(x => press(x, false));
    $('#likemsg').textContent = yes ? 'Segnato! Domani più pezzi come questo.' : 'Ok, meno pezzi così. Se vuoi, dimmi perché.';
  });
  $('#tags').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; press(b, on);
    const l = like(); l.tags = (l.tags || []).filter(x => x !== b.textContent); if (on) l.tags.push(b.textContent); save();
  });
}

function quiz(el, Q, mode) {
  el.innerHTML = Q.map((q, i) => `<div class="qz" role="group" aria-labelledby="${el.id}q${i}"><p class="qh" id="${el.id}q${i}"><span>${i + 1}.</span><span>${esc(q[0])}</span></p><div class="opts">${q[1].map((o, j) => `<button type="button" data-q="${i}" data-o="${j}"><span class="l">${'abcd'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div><p class="r" id="${el.id}r${i}" aria-live="polite"></p></div>`).join('');
  el.onclick = e => {
    const b = e.target.closest('button[data-q]'); if (!b || b.disabled) return;
    const i = +b.dataset.q, q = Q[i], ok = +b.dataset.o === q[2], box = b.closest('.qz'), r = $('#' + el.id + 'r' + i), all = [...box.querySelectorAll('button')];
    if (ok) { b.classList.add('ok'); all.forEach(x => x.disabled = true); r.className = 'r okc'; r.textContent = 'Giusto! ' + (q[3] || ''); }
    else if (mode === 'retry') { b.classList.add('no'); b.disabled = true; r.className = 'r noc'; r.textContent = 'Non proprio, riprova.'; }
    else { b.classList.add('no'); all.forEach((x, j) => { x.disabled = true; if (j === q[2]) x.classList.add('ok'); }); r.className = 'r noc'; r.textContent = 'Non proprio. ' + (q[3] || ''); }
    if (el.id === 'drill' && [...el.querySelectorAll('.qz')].every(z => z.querySelector('button.ok'))) doneTask('er');
  };
}

/* ---------- Grammatica ---------- */
let built = [];
function bld() {
  const B = P.grammar.build, S = B.words;
  $('#slot').innerHTML = built.map((i, k) => `<button type="button" class="word" data-k="${k}" aria-label="Togli ${esc(S[i])}">${esc(S[i])}</button>`).join('');
  $('#pool').innerHTML = B.shuffle.filter(i => !built.includes(i)).map(i => `<button type="button" class="word" data-i="${i}">${esc(S[i])}</button>`).join('');
  const r = $('#bres');
  if (built.length === S.length) {
    const ok = built.map(i => S[i]).join(' ') === S.join(' ');
    r.className = 'res ' + (ok ? 'okc' : 'noc'); r.textContent = ok ? 'Perfetto! Ora diglielo davvero.' : 'Quasi. ' + (B.hint || 'Riprova.');
    if (ok) doneTask('grammatica');
  } else r.textContent = '';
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
  $('#gparts').innerHTML = G.parts.map((p, i) => {
    const k = G.id + ':' + i, on = st.gk.includes(k);
    return `<div class="box${on ? ' known' : ''}" data-gk="${esc(k)}"><div class="bh"><h3>${esc(p.h)} <span class="meta" lang="en">${esc(p.gloss)}</span></h3><button type="button" class="btn sm" aria-pressed="${on}">${on ? 'Segnata come nota' : 'Lo sapevo già'}</button></div><ul class="ex">${p.ex.map(x => `<li><span class="it">${esc(x[0])}</span>${x[1] ? `<span class="en" lang="en">${esc(x[1])}</span>` : ''}</li>`).join('')}</ul></div>`;
  }).join('');
  $('#gparts').addEventListener('click', e => {
    const b = e.target.closest('.bh button'); if (!b) return; const box = b.closest('.box'), k = box.dataset.gk, on = b.getAttribute('aria-pressed') !== 'true';
    press(b, on); box.classList.toggle('known', on); b.textContent = on ? 'Segnata come nota' : 'Lo sapevo già';
    st.gk = st.gk.filter(x => x !== k); if (on) st.gk.push(k); save();
  });
  $('#gknown').onclick = () => {
    G.parts.forEach((_, i) => { const k = G.id + ':' + i; if (!st.gk.includes(k)) st.gk.push(k); });
    st.lk[G.id] = true; doneTask('grammatica'); save();
    $$('#gparts .box').forEach(b => { b.classList.add('known'); const x = b.querySelector('.bh button'); press(x, true); x.textContent = 'Segnata come nota'; });
    $('#gknown').disabled = true; $('#gkmsg').textContent = 'Lezione segnata come nota. Domani te ne do una più avanzata su questo tema.';
  };
  if (st.lk[G.id]) $('#gknown').disabled = true;
  $('#bprompt').textContent = G.build.prompt;
  $('#pool').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; built.push(+b.dataset.i); bld(); ($('#pool button') || $('#breset')).focus(); });
  $('#slot').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; built.splice(+b.dataset.k, 1); bld(); });
  $('#breset').onclick = () => { built = []; bld(); };
  $('#lessons').addEventListener('click', e => { const b = e.target.closest('[data-lk]'); if (!b) return; const k = b.dataset.lk; st.lk[k] = !st.lk[k]; save(); lessons(); $(`[data-lk="${k}"]`)?.focus(); });
  bld(); lessons();
}

/* ---------- Kevin ---------- */
let ki = 0;
const phr = p => `<li><span class="it">${esc(p[0])}</span>${p[1] ? `<span class="en" lang="en">${esc(p[1])}</span>` : ''}</li>`;
function kv() { const k = P.kevin.prompts[ki]; $('#kq').textContent = k.q; $('#kwhy').textContent = k.why || ''; $('#kph').innerHTML = k.phrases.map(phr).join(''); $('#kfu').innerHTML = k.followups.map(p => phr([p])).join(''); }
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
function vq() { const q = P.voice.questions[vi]; $('#vq').textContent = q[0]; $('#vuse').textContent = q[1]; clearInterval(vt); $('#vt').textContent = '0:30'; $('#vgo').textContent = 'Avvia 30 secondi'; }
function initVoice() {
  const SH = P.voice.shadow, canSay = 'speechSynthesis' in window;
  $('#shadow').innerHTML = SH.map((s, i) => `<li><span class="it">${esc(s)}</span><span class="row" style="margin:0">${canSay ? `<button type="button" class="btn sm" data-say="${i}">Ascolta</button>` : ''}<button type="button" class="btn sm" data-rep aria-pressed="false">Ripetuta</button></span></li>`).join('');
  $('#shadow').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.say) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(SH[+b.dataset.say]); u.lang = 'it-IT'; u.rate = .95; speechSynthesis.speak(u); } catch (err) { cheer('Audio non disponibile qui.'); } }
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
    return `<details${i ? '' : ' open'}><summary>${esc(m[0])}</summary><p>${esc(m[1])}</p><ul class="ex">${m[2].map(x => `<li><span class="it">${esc(x)}</span></li>`).join('')}</ul><div class="row" style="margin-bottom:0"><button type="button" class="btn sm" data-m="${esc(m[0])}" aria-pressed="${on}">${on ? 'Fatto ✓' : 'L\'ho fatto'}</button></div></details>`; }).join('');
  $('#miss').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true';
    press(b, on); b.textContent = on ? 'Fatto ✓' : 'L\'ho fatto'; st.missions[b.dataset.m] = on; save();
    if (on) { doneTask('coraggio'); cheer('Missione compiuta. Brava!'); }
  });
}

/* ---------- Diario ---------- */
function plans() { $('#plans').innerHTML = st.plans.map((p, i) => `<li><b>${esc(p[0])}</b><span>${esc(p[1])}</span><button type="button" class="btn sm" data-px="${i}" aria-label="Togli: ${esc(p[1])}">Togli</button></li>`).join(''); }
function initDiary() {
  $$('#mood button').forEach(b => press(b, st.mood.includes(b.textContent)));
  $('#mood').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; press(b, on);
    st.mood = st.mood.filter(x => x !== b.textContent); if (on) st.mood.push(b.textContent); save();
  });
  $('#ci').value = st.ci || ''; $('#jr').value = st.jr || '';
  $('#ci').addEventListener('input', () => { st.ci = $('#ci').value; save(); });
  $('#jr').addEventListener('input', () => { st.jr = $('#jr').value; save(); });
  $('#cisave').onclick = () => { const v = $('#ci').value.trim(); if (!v) { $('#cimsg').textContent = 'Scrivi prima una frase, anche corta.'; $('#ci').focus(); return; } st.ci = v; save(); doneTask('ci'); $('#cimsg').textContent = 'Check-in salvato. Lo uso per il pacchetto di domani.'; };
  $('#jsave').onclick = () => { const v = $('#jr').value.trim(); if (!v) { $('#jmsg').textContent = 'Scrivi prima qualche frase.'; $('#jr').focus(); return; } st.jr = v; save(); doneTask('jr'); $('#jmsg').textContent = 'Diario salvato. La correzione arriva domattina.'; };
  $('#jcopy').onclick = async () => {
    const v = $('#jr').value.trim(); if (!v) { $('#jmsg').textContent = 'Scrivi prima qualche frase.'; $('#jr').focus(); return; }
    st.jr = v; save(); doneTask('jr');
    const txt = 'Sono una ragazza serba di 27 anni, livello B2 di italiano, vivo a Torino con il mio ragazzo italiano Kevin. Correggi il mio diario come farebbe un\'amica italiana: 1) riscrivi il testo corretto e naturale, mantenendo il mio stile; 2) spiega in breve ogni errore; 3) suggerisci 2 espressioni che un italiano userebbe al posto delle mie. Ecco il testo:\n\n' + v;
    copyText(txt, $('#jfall'), $('#jmsg'), 'Copiato per Claude. Ora incollalo nell\'app Claude.');
  };
  $('#pform').addEventListener('submit', e => { e.preventDefault(); const v = $('#pnew').value.trim(); if (!v) return; const m = v.match(/^(\S{2,4})\s*[:·.-]\s*(.+)$/); st.plans.push(m ? [m[1], m[2]] : ['Presto', v]); $('#pnew').value = ''; save(); plans(); cheer('Piano aggiunto.'); });
  $('#plans').addEventListener('click', e => { const b = e.target.closest('[data-px]'); if (!b) return; st.plans.splice(+b.dataset.px, 1); save(); plans(); });
  $('#story').innerHTML = (P.story || []).map(s => mcard({d: s[0], title: s[1], xh: em(s[2]), lab: s[3], img: s[4]})).join('');
  const C = P.correction;
  $('#corrbox').previousElementSibling.hidden = $('#corrbox').hidden = !C;
  if (C) { $('#corr').innerHTML = corr(C.text); $('#corrwhy').innerHTML = (C.why || []).map(w => `<li><b>${esc(w[0])}</b>: ${esc(w[1])}</li>`).join(''); }
  plans();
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
function initWords() {
  bars($('#errbars'), P.errors.bars, n => n + '×');
  quiz($('#drill'), P.errors.drill, 'reveal');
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
  return {app: 'la-mia-vita-in-italiano', exported: new Date().toISOString(), pack: P.date, today: dayData(), previousDays: st.hist,
    profile: {me: st.me, topics: st.topics, plans: st.plans, learnedRemoved: st.lx, sources: st.srcs, dailyTime: st.time || '60'},
    known: {words: st.known, phrases: st.pk, grammarParts: st.gk, lessons: Object.keys(st.lk).filter(k => st.lk[k])},
    savedWords: st.mine};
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
  $('#export').onclick = () => copyText(JSON.stringify(exportData(), null, 1), $('#expfall'), $('#expmsg'), 'Copiato. Incollalo nel progetto Claude che prepara i pacchetti.');
}
async function offInfo() {
  const el = $('#offinfo');
  if (!('serviceWorker' in navigator)) { el.textContent = 'Questo browser non salva l\'app per l\'offline.'; return; }
  let n = 0; try { const c = await caches.open('mvi-packs'); n = (await c.keys()).filter(r => /\d{4}-\d\d-\d\d\.json$/.test(r.url)).length; } catch (e) {}
  el.textContent = `L'app è salvata sul telefono. Pacchetti disponibili offline: ${n || 1}. Ogni volta che apri l'app con internet scarica quello nuovo e tiene gli ultimi 7.`;
}

/* ---------- Routing ---------- */
const TAB = {grammatica: 'notizie', coraggio: 'kevin', voce: 'kevin', impostazioni: 'oggi'};
const wideMQ = matchMedia('(min-width:900px)');
let cur = '';
function markNav() { const tab = wideMQ.matches ? cur : (TAB[cur] || cur); $$('#nav a').forEach(a => a.dataset.p === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); }
function route(e) {
  const [h, sub] = (location.hash || '#oggi').slice(1).split('/'); const p = document.getElementById('p-' + h) ? h : 'oggi'; cur = p;
  $$('.page').forEach(s => s.classList.toggle('on', s.id === 'p-' + p));
  if (p === 'notizie') showArt(Math.max(0, Math.min(P.articles.length - 1, (+sub || 1) - 1)));
  if (p === 'impostazioni') offInfo();
  markNav(); closePop(); scrollTo(0, 0);
  if (e) { const h1 = $('#p-' + p + ' h1'); h1 && h1.focus({preventScroll: true}); }
}
function net() { const o = $('#offline'); o.textContent = navigator.onLine ? 'Pronto anche offline' : 'Offline: usi il pacchetto salvato'; o.classList.toggle('off', !navigator.onLine); }

/* ---------- Start ---------- */
async function start() {
  net(); addEventListener('online', net); addEventListener('offline', net);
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
  st.lastPack = P.date; newDay(P.date);
  initToday(); initNews(); initGrammar(); initKevin(); initVoice(); initCourage(); initDiary(); initWords(); initSettings();
  addEventListener('hashchange', route); wideMQ.addEventListener('change', markNav); route();
}
start();
})();
