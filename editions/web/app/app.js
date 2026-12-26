{
/* OpenKubes Operator Trainer – Web Edition (also published as the Claude Artifact). Static, no backend.
   Content comes only from the versioned bundle academy/academy.<lang>.json built from openkubes/ok-academy;
   edition texts from i18n/<lang>.json. Progress lives in the browser and is exchanged as progress/v1. */
const KEY = 'okot.v1', LKEY = 'okot.lang';
const LANGS = ['en', 'de'];
let CONFIG = null;
const IV = [0, 1, 3, 7, 14];
const CACHE = {};
let D = null, U = null, lang = 'en';
const main = document.getElementById('main');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const t = (k, v) => { let s = k.split('.').reduce((o, x) => o?.[x], U) ?? k; for (const n in v || {}) s = s.replaceAll(`{${n}}`, v[n]); return s; };
const te = (k, v) => esc(t(k, v));
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return dstr(new Date(y, m - 1, d + n)); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mBadge = m => m ? `<span class="badge m-${esc(m)}">${esc((D.meta.maturity.find(x => x.id === m) || {}).label || m)}</span>` : '';
const fmtDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(U.locale, { day: 'numeric', month: 'long', year: 'numeric' }); };

/* ---------- State (shared across languages: IDs are identical) ---------- */
const blank = () => ({ v: 1, read: {}, cards: {}, quiz: {}, scen: {}, days: {}, act: {}, goal: null });
let S = blank();
let storageOk = true;
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(blank(), JSON.parse(raw)); }
  catch (e) { storageOk = false; }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { storageOk = false; } }
const goal = () => S.goal || D.meta.dailyGoal;
const ptsToday = () => S.days[today()] || 0;
const actToday = () => (S.act[today()] ||= { l: 0, c: 0, q: 0, s: 0 });
function addPts(kind) {
  const d = today();
  S.days[d] = (S.days[d] || 0) + D.meta.points[{ l: 'lesson', c: 'card', q: 'quiz', s: 'scenario' }[kind]];
  actToday()[kind]++;
  save();
}
function streak() {
  let d = today(), n = 0;
  if (!S.days[d]) d = addDays(d, -1);
  while (S.days[d]) { n++; d = addDays(d, -1); }
  return n;
}
const lessons = () => D.chapters.flatMap(c => (c.lessons || []).map(l => ({ ...l, ch: c.n })));
/* CLI quickstart: lessons in the order you do them (hosts before ok init). */
const QUICKSTART = ['2.1', '4.1', '3.1', '5.1', '6.1', '8.1', '7.1', '9.1'];
/* Console learning path: chapter 10 in reading order. */
const CONSOLE_PATH = ['10.1', '10.2', '10.3', '10.4', '10.5', '10.6', '10.7'];
/* Quick Install: one command for OpenKubes Console on a local Kind cluster (quick-install/Makefile). */
const QUICK_INSTALL = 'mkdir ok-quick-install && cd ok-quick-install\ncurl -fsSLO https://raw.githubusercontent.com/openkubes/ok-academy/main/quick-install/Makefile\nmake quick-install';
const pathLessons = ids => ids.map(id => lessons().find(l => l.id === id)).filter(Boolean);
const quickstart = () => pathLessons(QUICKSTART);
/* One Start-page panel per learning path; p = i18n/DOM prefix (qs = BYOH quickstart, cs = Console). */
const pathPanel = (p, ls) => ls.length ? `<section class="panel qs" aria-labelledby="h-${p}">
    <div class="qshead">
      <div><p class="eyebrow">${te(p + 'Eyebrow')}</p><h2 id="h-${p}">${te(p + 'Title')}</h2><p class="muted">${te(p + 'Lead')}</p></div>
      <button class="pri" id="${p}go" type="button">${te(ls.some(l => S.read[l.id]) ? p + 'Continue' : p + 'Start')}</button>
    </div>
    <ol class="qssteps">${ls.map((l, i) => `<li class="${S.read[l.id] ? 'done' : ''}"><button type="button" data-${p}="${esc(l.id)}"><span class="n" aria-hidden="true">${i + 1}</span>${esc(l.title.replace(/^(Quickstart|Console) \d+: /, ''))}</button></li>`).join('')}</ol>
  </section>` : '';
function dueCards() {
  const d = today();
  return D.cards.filter(c => { const s = S.cards[c.id]; return !s || s.due <= d; });
}

/* ---------- Language ---------- */
async function getJSON(path) { const r = await fetch(path); if (!r.ok) throw new Error(path); return r.json(); }
async function loadLang(l, onStep) {
  if (CACHE[l]) return CACHE[l];
  if (!CONFIG) CONFIG = await getJSON('config.json');
  if (onStep) onStep(1, 3);
  const [bundle, ui] = await Promise.all([getJSON(`academy/academy.${l}.json`), getJSON(`i18n/${l}.json`)]);
  if (onStep) onStep(3, 3);
  if (bundle.format !== 'openkubes.academy/bundle/v1') throw new Error('bundle format');
  return (CACHE[l] = academyAdapt(bundle, ui, CONFIG));
}
function applyChrome() {
  document.documentElement.lang = lang;
  document.querySelectorAll('.nav a').forEach(a => a.textContent = t('nav.' + a.dataset.v));
  document.querySelector('.nav').setAttribute('aria-label', t('navAria'));
  document.getElementById('ver').textContent = `v${D.meta.version} · ${D.meta.audience}`;
  const lb = document.getElementById('lang');
  lb.textContent = t('switchTo');
  lb.setAttribute('aria-label', t('switchAria'));
  const lg = document.querySelectorAll('#legal a'); lg[0].textContent = t('imprint'); lg[1].textContent = t('privacy');
  document.getElementById('storage').textContent = t('storageNote');
  document.getElementById('foot').textContent = t('footer', { v: D.meta.version, d: fmtDate(D.meta.stand) }) + ` · Curriculum ${D.meta.curriculum}`;
  // Address change: progress lives in local storage per origin, so visitors on a retired host are asked to
  // export here and import at the canonical host. Nothing is transferred automatically.
  const site = CONFIG.site || {}, mv = document.getElementById('moved');
  if (site.canonicalHost && (site.retiredHosts || []).includes(location.hostname)) {
    const url = 'https://' + site.canonicalHost + '/';
    mv.innerHTML = `${te('moved', { host: site.canonicalHost })} <a href="#fortschritt">${te('movedExport')}</a> · <a href="${esc(url)}">${esc(site.canonicalHost)}</a>`;
    mv.hidden = false;
  }
}
async function setLang(l) {
  try { D = await loadLang(l); } catch (e) { return; }
  lang = l; U = D.ui;
  try { localStorage.setItem(LKEY, l); } catch (e) { }
  cq = null; qs = null; sOrder = null; aPhase = 'all';
  applyChrome();
  route();
}

/* ---------- Routing ---------- */
const VIEWS = { start, lernen, tutor, karten, quiz, szenarien, aktionen, reife, fortschritt };
function route() {
  const v = (location.hash || '#start').slice(1);
  const name = VIEWS[v] ? v : 'start';
  document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.v === name));
  VIEWS[name]();
  window.scrollTo(0, 0);
}
function go(v) { if (location.hash === '#' + v) route(); else location.hash = v; }

/* ---------- Start ---------- */
function ring(p) {
  const c = 2 * Math.PI * 40, f = Math.min(1, p);
  return `<svg class="ring" viewBox="0 0 96 96" role="img" aria-label="${te('ringAria', { n: Math.round(f * 100) })}">
    <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#19a7f2"/><stop offset=".5" stop-color="#1947e5"/><stop offset="1" stop-color="#7950ed"/></linearGradient></defs>
    <circle cx="48" cy="48" r="40" fill="none" stroke="var(--line)" stroke-width="9"/>
    <circle cx="48" cy="48" r="40" fill="none" stroke="url(#rg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${f * c} ${c}" transform="rotate(-90 48 48)"/>
    <text x="48" y="54" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor">${Math.round(f * 100)}%</text></svg>`;
}
/* Decorative chapter icons (local inline SVG, stroke icons) and accent colours, by chapter number. */
const CH_ICON = [
  ['var(--blue)', '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z"/>'],
  ['var(--violet)', '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>'],
  ['var(--sky)', '<path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v2.5h16V17"/>'],
  ['var(--violet)', '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3m0 13v3M2.5 12h3m13 0h3M5.3 5.3l2.1 2.1m9.2 9.2 2.1 2.1m0-13.4-2.1 2.1m-9.2 9.2-2.1 2.1"/>'],
  ['var(--teal)', '<rect x="3.5" y="4" width="17" height="6.5" rx="1.5"/><rect x="3.5" y="13.5" width="17" height="6.5" rx="1.5"/><path d="M7 7.25h.01M7 16.75h.01"/>'],
  ['var(--teal)', '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="m10.8 7.2-4.6 8.6m7-8.6 4.6 8.6M7.5 18h9"/>'],
  ['var(--orange)', '<path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z"/>'],
  ['var(--blue)', '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4m8-4v4"/>'],
  ['var(--orange)', '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8.3 7.5 9.5 4.3-1.2 7.5-5 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/>'],
  ['var(--violet)', '<path d="M12 3v3m0 12v3M3 12h3m12 0h3M6.6 6.6l2.1 2.1m6.6 6.6 2.1 2.1m0-10.8-2.1 2.1m-6.6 6.6-2.1 2.1"/><circle cx="12" cy="12" r="2"/>']
];
const chIcon = n => { const [c, d] = CH_ICON[n % CH_ICON.length]; return `<span class="ic" style="--c:${c}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`; };
const ICON_STREAK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f47b16" d="M12 2.5c.6 3-1.9 4.6-3.2 6.6C7.4 11.2 7 12.6 7 14a5 5 0 0 0 10 0c0-2.3-1.2-4-2.2-5.2-.2 1.3-.8 2.3-1.8 2.8.4-3.3-.3-6.6-1-9.1z"/></svg>';
const ICON_POINTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#7950ed" d="m12 2.8 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';
function chapterProgress(ch) {
  const ls = ch.lessons || [];
  if (!ls.length) return null;
  const read = ls.filter(l => S.read[l.id]).length / ls.length;
  const cs = D.cards.filter(c => c.ch === ch.n);
  const known = cs.length ? cs.filter(c => (S.cards[c.id]?.b || 0) >= 2).length / cs.length : 0;
  const qq = D.quiz.filter(q => q.ch === ch.n);
  const qok = qq.length ? qq.filter(q => S.quiz[q.id]?.last).length / qq.length : 0;
  return Math.round((read * 0.4 + known * 0.3 + qok * 0.3) * 100);
}
function start() {
  const a = actToday(), due = dueCards().length;
  const next = lessons().find(l => !S.read[l.id]);
  const nextScen = D.scenarios.find(s => !S.scen[s.id]) || D.scenarios[0];
  const tasks = [
    next ? { done: a.l >= 1, t: t('taskLesson', { x: `${next.id} ${next.title}` }), m: `${next.min} min`, go: 'lernen', btn: t('btnRead'), les: next.id }
         : { done: true, t: t('taskAllRead'), m: '', go: 'lernen', btn: t('btnView') },
    { done: a.c >= 10 || (due === 0 && a.c > 0), t: t('taskCards', { n: due }), m: '8 min', go: 'karten', btn: t('btnCards') },
    { done: a.q >= 5, t: t('taskQuiz'), m: '6 min', go: 'quiz', btn: t('btnQuestions') },
    { done: a.s >= 1, t: t('taskScen', { x: nextScen.title }), m: '4 min', go: 'szenarien', btn: t('btnGo'), scen: nextScen.id }
  ];
  const p = ptsToday() / goal();
  const wd = new Date().toLocaleDateString(U.locale, { weekday: 'short', day: 'numeric', month: 'short' });
  const heroTitle = te('heroTitle').replace('OpenKubes', '<span class="hl">OpenKubes</span>');
  const qs = quickstart(), qsNext = qs.find(l => !S.read[l.id]) || qs[0];
  const cs = pathLessons(CONSOLE_PATH), csNext = cs.find(l => !S.read[l.id]) || cs[0];
  main.innerHTML = `
  <section class="hero" aria-labelledby="h-hero">
    <div>
      <p class="eyebrow">OpenKubes Academy</p>
      <h1 id="h-hero">${heroTitle}</h1>
      <p class="lead">${te('heroLead')}</p>
      <div class="row">${qs.length ? `<button class="pri" id="qshero" type="button">${te('qsHero')}</button>` : ''}<button${qs.length ? '' : ' class="pri"'} id="cont" type="button">${te('continueLearning')}</button><button id="explore" type="button">${te('exploreChapters')}</button></div>
    </div>
    <img class="ill" src="assets/hero-cube.svg" alt="" width="480" height="360">
  </section>
  ${cs.length ? `<section class="panel qs qi" aria-labelledby="h-qi">
    <div class="qshead">
      <div><p class="eyebrow">${te('qiEyebrow')}</p><h2 id="h-qi">${te('qiTitle')}</h2><p class="muted">${te('qiLead')}</p></div>
      <button id="qidetail" type="button">${te('qiDetail')}</button>
    </div>
    <pre class="qicmd"><code>${esc(QUICK_INSTALL)}</code></pre>
    <p class="muted">${te('qiNote')}</p>
  </section>` : ''}
  ${pathPanel('qs', qs)}
  ${pathPanel('cs', cs)}
  <div class="today">
    <section class="panel" aria-labelledby="h-today">
      <div class="dayhead">${ring(p)}
        <div><h2 id="h-today" style="font-size:22px;margin:0">${te('today')} · ${esc(wd)}</h2>
        <p class="muted" style="margin:4px 0 0">${ptsToday() >= goal() ? te('goalDone') : te('goalLeft', { n: goal() - ptsToday() })}</p>
        <div class="stats"><div>${ICON_STREAK}<b>${streak()}</b><span>${te('streak')}</span></div><div>${ICON_POINTS}<b>${ptsToday()}</b><span>${te('ptsToday')}</span></div></div></div>
      </div>
      <ul class="tasks">${tasks.map((x, i) => `<li class="${x.done ? 'done' : ''}"><i class="dot" aria-hidden="true"></i><span>${esc(x.t)} <small class="muted">${x.m ? '· ' + esc(x.m) : ''}</small></span><button data-task="${i}">${esc(x.btn)}</button></li>`).join('')}</ul>
    </section>
    <section aria-labelledby="h-ch">
      <h2 id="h-ch" class="sechead" tabindex="-1"><img src="favicon.svg" alt="" width="26" height="26">${te('chapters')}</h2>
      <div class="chaps">${D.chapters.map(c => { const pr = chapterProgress(c); return `
        <a class="chap" href="#lernen" data-ch="${c.n}">
          ${chIcon(c.n)}
          <span class="meta">${te('chapter')} ${c.n} ${pr === null ? `<span class="st ph">${te('placeholder')}</span>` : `<span class="st av">${te('available')}</span> · ${pr} %`}</span>
          <h3>${esc(c.title)}</h3>
          ${pr === null ? `<span class="obj">${te('objectivesSet')}</span>` : `<div class="bar"><i style="width:${pr}%"></i></div>`}
        </a>`; }).join('')}</div>
    </section>
  </div>`;
  document.getElementById('cont').onclick = () => main.querySelector('[data-task="0"]').click();
  const openLesson = id => { cur.l = id; cur.ch = +id.split('.')[0]; go('lernen'); };
  if (qs.length) {
    document.getElementById('qshero').onclick = document.getElementById('qsgo').onclick = () => openLesson(qsNext.id);
    main.querySelectorAll('[data-qs]').forEach(b => b.onclick = () => openLesson(b.dataset.qs));
  }
  if (cs.length) {
    document.getElementById('qidetail').onclick = () => openLesson(cs[0].id);
    document.getElementById('csgo').onclick = () => openLesson(csNext.id);
    main.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => openLesson(b.dataset.cs));
  }
  document.getElementById('explore').onclick = () => { const h = document.getElementById('h-ch'); h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); };
  main.querySelectorAll('[data-task]').forEach(b => b.onclick = () => {
    const x = tasks[+b.dataset.task];
    if (x.les) { cur.l = x.les; cur.ch = +x.les.split('.')[0]; }
    if (x.scen) scenCur = x.scen;
    go(x.go);
  });
  main.querySelectorAll('[data-ch]').forEach(el => el.onclick = () => { cur.ch = +el.dataset.ch; cur.l = null; });
}

/* ---------- Figures ---------- */
function figArch() {
  const f = k => esc(t('fig.' + k));
  const box = (x, y, w, h, ti, sub, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill || 'none'}" stroke="currentColor" stroke-width="1.6"/>
    <text x="${x + 14}" y="${y + 26}" font-size="15" font-weight="600" fill="currentColor">${ti}</text>${(sub || []).map((s, i) => `<text x="${x + 14}" y="${y + 50 + i * 20}" font-size="13" fill="currentColor" opacity=".8">${s}</text>`).join('')}`;
  const arrow = (x1, y1, x2, y2, l) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--acc2)" stroke-width="2" marker-end="url(#ah)"/>${l ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 8}" text-anchor="middle" font-size="10" fill="var(--acc2)">${l}</text>` : ''}`;
  return `<figure><svg viewBox="0 0 800 330" role="img" aria-label="${f('archAria')}">
    <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="var(--acc2)"/></marker></defs>
    ${box(6, 40, 196, 120, f('ws'), [f('wsMake'), f('wsOk'), f('wsWs')])}
    ${box(270, 20, 240, 190, f('mgmtHost'), [])}
    ${box(286, 58, 208, 140, f('mgmtCluster'), [f('capi'), f('byoh'), f('guard'), f('audit')], 'var(--accbg)')}
    ${box(580, 20, 214, 290, f('wl'), [])}
    ${box(596, 58, 182, 100, f('cp'), ['Ubuntu · AMD64', f('agent')])}
    ${box(596, 192, 182, 100, f('worker'), ['Ubuntu · AMD64', f('agent')])}
    ${box(270, 250, 240, 60, f('collector'), [f('collectorSub')])}
    ${arrow(202, 100, 282, 100, f('ssh'))}
    ${arrow(510, 108, 592, 108, f('life'))}
    ${arrow(510, 170, 592, 230, '')}
    ${arrow(390, 210, 390, 246, '')}
  </svg><figcaption>${f('archCap')}</figcaption></figure>`;
}
function figFlow() {
  const lane = (n, steps, adm) => `<div class="lane"><b>${n}</b>${steps.map(s => `<span class="st ${adm ? 'adm' : ''}">${s}</span>`).join('<span class="ar" aria-hidden="true">→</span>')}</div>`;
  return `<figure class="flow" aria-label="${te('fig.flowAria')}">
    ${D.flow.map(ln => lane(esc(ln.label), ln.steps.map(esc), ln.phase === 'administrator')).join('')}
    <figcaption>${te('fig.flowCap')}</figcaption></figure>`;
}

/* ---------- Learn ---------- */
const cur = { ch: 0, l: null };
function block(b) {
  if (b.t === 'p') return `<p>${fmt(b.x)}</p>`;
  if (b.t === 'h') return `<h3>${fmt(b.x)}</h3>`;
  if (b.t === 'ul') return `<ul>${b.x.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`;
  if (b.t === 'note') return `<div class="note">${b.m ? mBadge(b.m) : `<b>${te('tip')}</b> `}${fmt(b.x)}</div>`;
  if (b.t === 'fig') return b.x === 'arch' ? figArch() : figFlow();
  return '';
}
function lernen() {
  const ch = D.chapters.find(c => c.n === cur.ch) || D.chapters[0];
  const sel = `<label class="row" style="margin-bottom:20px"><span class="muted">${te('chapter')}</span>
    <select id="chsel">${D.chapters.map(c => `<option value="${c.n}" ${c.n === ch.n ? 'selected' : ''}>${c.n} · ${esc(c.title)}${c.lessons ? '' : ' ' + te('phSuffix')}</option>`).join('')}</select></label>`;
  if (!ch.lessons) {
    main.innerHTML = `${sel}<h1>${ch.n} · ${esc(ch.title)}</h1>
      <p class="lead">${te('phLead')}</p>
      <div class="grid"><section class="panel"><h3>${te('objectives')}</h3><ul>${ch.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul></section>
      <section class="panel"><h3>${te('topics')}</h3><div class="row">${ch.topics.map(x => `<span class="badge">${esc(x)}</span>`).join('')}</div></section></div>`;
  } else {
    const l = ch.lessons.find(x => x.id === cur.l) || ch.lessons[0];
    cur.l = l.id;
    const i = ch.lessons.indexOf(l), nx = ch.lessons[i + 1];
    main.innerHTML = `${sel}<div class="lesson">
      <nav aria-label="${te('lessonsAria')}"><p class="muted" style="font-size:13px;margin:0 0 6px">${te('tocInfo', { o: ch.objectives.length, l: ch.lessons.length })}</p>
        <ul class="toc">${ch.lessons.map(x => `<li><button data-l="${x.id}" class="${x.id === l.id ? 'on' : ''} ${S.read[x.id] ? 'rd' : ''}">${x.id} ${esc(x.title)}</button></li>`).join('')}</ul></nav>
      <article class="body"><p class="muted" style="margin:0">${te('chapter')} ${ch.n} · ${esc(ch.title)} · ${l.min} min</p>
        <h1 style="font-size:clamp(28px,4vw,40px)">${l.id} ${esc(l.title)}</h1>
        ${l.blocks.map(block).join('')}
        <div class="row" style="margin-top:28px">${S.read[l.id] ? `<span class="muted">${te('read')}</span>` : `<button class="pri" id="rd">${te('markRead', { n: D.meta.points.lesson })}</button>`}
        ${nx ? `<button id="nx">${te('next', { x: `${nx.id} ${nx.title}` })}</button>` : ''}</div>
      </article></div>`;
    main.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { cur.l = b.dataset.l; lernen(); window.scrollTo(0, 0); });
    const rd = document.getElementById('rd');
    if (rd) rd.onclick = () => { S.read[l.id] = today(); addPts('l'); lernen(); };
    const nb = document.getElementById('nx');
    if (nb) nb.onclick = () => { cur.l = nx.id; lernen(); window.scrollTo(0, 0); };
  }
  document.getElementById('chsel').onchange = e => { cur.ch = +e.target.value; cur.l = null; lernen(); };
}

/* ---------- Flashcards (Leitner, 5 boxes) ---------- */
let cq = null, cShow = false;
function karten() {
  if (!cq || !cq.length) cq = shuffle(dueCards()).slice(0, 15).map(c => c.id);
  const byId = id => D.cards.find(c => c.id === id);
  const counts = [0, 1, 2, 3, 4].map(b => D.cards.filter(c => (S.cards[c.id]?.b || 0) === b).length);
  const head = `<h1>${te('cardsTitle')}</h1><p class="lead">${te('cardsLead')}</p>
    <div class="boxes" aria-label="${te('boxesAria')}">${counts.map((n, i) => `<div><b>${n}</b>${te('box', { n: i + 1 })}</div>`).join('')}</div>`;
  if (!cq.length) {
    main.innerHTML = `${head}<div class="panel card" style="margin-top:20px"><p>${te('noDue')}</p><div><button id="all">${te('practiceAll')}</button></div></div>`;
    document.getElementById('all').onclick = () => { cq = shuffle(D.cards).slice(0, 15).map(c => c.id); karten(); };
    return;
  }
  const c = byId(cq[0]);
  main.innerHTML = `${head}<p class="muted" style="margin:20px 0 8px">${te('inRound', { c: c.ch, n: cq.length })}</p>
    <div class="panel card"><div>${esc(c.f)}</div>${cShow ? `<div class="back">${esc(c.b)}</div>` : ''}
    <div class="row" style="justify-content:center">${cShow ? `<button id="no">${te('notKnown')}</button><button class="pri" id="yes">${te('known', { n: D.meta.points.card })}</button>` : `<button class="pri" id="show">${te('showAnswer')}</button>`}</div></div>`;
  if (!cShow) document.getElementById('show').onclick = () => { cShow = true; karten(); };
  else {
    document.getElementById('yes').onclick = () => rate(c, true);
    document.getElementById('no').onclick = () => rate(c, false);
  }
}
function rate(c, ok) {
  const s = S.cards[c.id] || { b: 0 };
  s.b = ok ? Math.min(4, s.b + 1) : 0;
  s.due = addDays(today(), ok ? IV[s.b] || 1 : 0);
  S.cards[c.id] = s;
  cq.shift();
  if (!ok) cq.push(c.id);
  cShow = false;
  if (ok) addPts('c'); else { actToday().c++; save(); }
  karten();
}

/* ---------- Quiz ---------- */
let qs = null, qi = 0, qAns = null, qChap = 'all', qScore = 0;
function newQuiz() {
  const pool = D.quiz.filter(q => qChap === 'all' || q.ch === +qChap);
  qs = shuffle(pool).slice(0, 5).map(q => ({ ...q, order: shuffle(q.o.map((_, i) => i)) }));
  qi = 0; qAns = null; qScore = 0;
}
function quiz() {
  if (!qs) newQuiz();
  const chs = [...new Set(D.quiz.map(q => q.ch))];
  const filt = `<label class="row"><span class="muted">${te('chapter')}</span><select id="qch"><option value="all">${te('all')}</option>${chs.map(n => `<option value="${n}" ${qChap === String(n) ? 'selected' : ''}>${te('chapter')} ${n}</option>`).join('')}</select></label>`;
  if (qi >= qs.length) {
    main.innerHTML = `<h1>${te('quizTitle')}</h1>${filt}<div class="panel" style="margin-top:20px"><h2>${te('result', { a: qScore, b: qs.length })}</h2><p class="muted">${te('resultNote')}</p><button class="pri" id="again">${te('newRound')}</button></div>`;
    document.getElementById('again').onclick = () => { newQuiz(); quiz(); };
  } else {
    const q = qs[qi];
    main.innerHTML = `<h1>${te('quizTitle')}</h1>${filt}<div class="panel" style="margin-top:20px"><p class="muted" style="margin:0">${te('qOf', { i: qi + 1, n: qs.length, c: q.ch })}</p>
      <h2 style="font-size:22px;margin-top:8px">${esc(q.q)}</h2>
      <div class="opts">${q.order.map(i => `<button data-o="${i}" ${qAns !== null ? 'disabled' : ''} class="${qAns === null ? '' : i === q.a ? 'ok' : i === qAns ? 'bad' : ''}">${esc(q.o[i])}</button>`).join('')}</div>
      ${qAns !== null ? `<div class="expl"><b>${qAns === q.a ? te('correct') : te('wrong')}</b> ${esc(q.e)}</div><div class="row" style="margin-top:16px"><button class="pri" id="qn">${qi + 1 < qs.length ? te('nextQ') : te('evaluate')}</button></div>` : ''}</div>`;
    main.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      qAns = +b.dataset.o;
      const ok = qAns === q.a;
      const r = S.quiz[q.id] || { n: 0, ok: 0 };
      r.n++; if (ok) r.ok++; r.last = ok; S.quiz[q.id] = r;
      if (ok) { qScore++; addPts('q'); } else { actToday().q++; save(); }
      quiz();
    });
    const nb = document.getElementById('qn');
    if (nb) nb.onclick = () => { qi++; qAns = null; quiz(); };
  }
  document.getElementById('qch').onchange = e => { qChap = e.target.value; newQuiz(); quiz(); };
}

/* ---------- Scenarios ---------- */
let scenCur = null, sAns = null, sOrder = null;
function szenarien() {
  const s = D.scenarios.find(x => x.id === scenCur) || D.scenarios[0];
  if (!sOrder || sOrder.id !== s.id) { sOrder = { id: s.id, o: shuffle(s.o.map((_, i) => i)) }; sAns = null; }
  main.innerHTML = `<h1>${te('scenTitle')}</h1><p class="lead">${te('scenLead')}</p>
    <div class="lesson"><nav aria-label="${te('scenAria')}"><ul class="toc">${D.scenarios.map(x => `<li><button data-s="${x.id}" class="${x.id === s.id ? 'on' : ''} ${S.scen[x.id] ? 'rd' : ''}">${esc(x.title)}</button></li>`).join('')}</ul></nav>
    <section class="panel"><p class="muted" style="margin:0">${te('chapter')} ${s.ch}</p><h2 style="font-size:24px;margin-top:6px">${esc(s.title)}</h2><p style="font-size:17px">${esc(s.sit)}</p>
      <div class="opts">${sOrder.o.map(i => `<button data-o="${i}" ${sAns !== null ? 'disabled' : ''} class="${sAns === null ? '' : i === s.a ? 'ok' : i === sAns ? 'bad' : ''}">${esc(s.o[i])}</button>`).join('')}</div>
      ${sAns !== null ? `<div class="expl"><b>${sAns === s.a ? te('correct') : te('scenWrong')}</b> ${esc(s.e)}</div><div class="row" style="margin-top:16px"><button id="snx">${te('nextScen')}</button></div>` : ''}
    </section></div>`;
  main.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { scenCur = b.dataset.s; sAns = null; szenarien(); });
  main.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    sAns = +b.dataset.o;
    if (sAns === s.a && !S.scen[s.id]) { S.scen[s.id] = today(); addPts('s'); }
    else { actToday().s++; save(); }
    szenarien();
  });
  const nb = document.getElementById('snx');
  if (nb) nb.onclick = () => { const i = D.scenarios.indexOf(s); scenCur = D.scenarios[(i + 1) % D.scenarios.length].id; sAns = null; szenarien(); };
}

/* ---------- AI Tutor ----------
   Guidance only: how to use the curriculum with ChatGPT or Claude through the OpenKubes Academy MCP server.
   No embedded chat, no requests to AI services, no progress leaves the browser. External links open in a new
   tab without referrer or opener. */
function tutor() {
  const T = U.tutor, M = CONFIG.mcp, L = CONFIG.tutorLinks;
  const ext = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  const steps = arr => `<ol class="steps">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
  const card = (name, internal, stepsArr, note, links) => `<section class="panel tutorcard">
      <h2>${esc(name)}</h2>
      <h3>${te('tutor.internal')}</h3><p>${esc(internal)}</p>
      <h3>${te('tutor.external')}</h3>${steps(stepsArr)}<p class="muted">${esc(note)}</p>
      <p class="row">${links}</p>
    </section>`;
  const fullPrompt = p => `${p.text}\n\n${T.guard}`;
  main.innerHTML = `<h1>${te('tutor.title')}</h1>
    <p class="lead">${te('tutor.lead')}</p>
    <section class="panel" style="margin-bottom:20px">
      <div class="row" style="justify-content:space-between"><h2 style="margin:0">${te('tutor.endpointTitle')}</h2><span class="badge m-experimental">${te('tutor.stage')}</span></div>
      <div class="cmd" style="margin:12px 0"><code id="mcpurl">${esc(M.endpoint)}</code><button class="copy" data-c="${esc(M.endpoint)}">${te('copy')}</button></div>
      <p class="muted" style="margin:0">${te('tutor.endpointNote', { c: D.meta.curriculum, s: M.serverVersion })}</p>
    </section>
    <div class="grid" style="margin-bottom:28px">
      ${card('ChatGPT', T.chatgptInternal, T.chatgptSteps, T.chatgptNote, `${ext(L.chatgpt, t('tutor.open', { n: 'ChatGPT' }))} · ${ext(L.chatgptGuide, t('tutor.guide'))}`)}
      ${card('Claude', T.claudeInternal, T.claudeSteps, T.claudeNote, `${ext(L.claude, t('tutor.open', { n: 'Claude' }))} · ${ext(L.claudeConnectors, t('tutor.connectors'))} · ${ext(L.claudeGuide, t('tutor.guide'))}`)}
    </div>
    <h2>${te('tutor.promptsTitle')}</h2>
    <p class="lead" style="font-size:16px">${te('tutor.promptsLead')}</p>
    <div class="grid">${T.prompts.map(p => `<article class="act prompt">
      <div class="row" style="justify-content:space-between"><h3>${esc(p.title)}</h3><button class="copy" data-c="${esc(fullPrompt(p))}">${te('copy')}</button></div>
      <p>${esc(p.text)}</p><p class="muted" style="font-size:13.5px;margin:0">${esc(T.guard)}</p>
    </article>`).join('')}</div>
    <p class="muted" style="margin-top:24px;font-size:14px">${te('tutor.privacy')}</p>`;
  main.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.c); b.textContent = t('copied'); } catch (e) { b.textContent = t('copyFail'); }
  });
}

/* ---------- Actions ---------- */
let aPhase = 'all', aAd = null;
function aktionen() {
  const A = D.actions;
  if (!A.adapters.some(x => x.id === aAd)) aAd = A.adapters[0].id;
  const list = A.actions.filter(a => aPhase === 'all' || a.phase === aPhase);
  const li = arr => arr && arr.length ? `<ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<span class="muted">–</span>';
  const verifiedCmd = a => a.verified[aAd];
  main.innerHTML = `<h1>${te('actTitle')}</h1>
    <p class="lead">${te('actLead')}</p>
    <div class="grid" style="margin-bottom:20px">${A.adapters.map(ad => `<section class="panel"><div class="row"><h3 style="margin:0">${esc(ad.name)}</h3>${mBadge(ad.status)}</div><p class="muted" style="margin:6px 0">${te('version', { v: ad.version })}</p><p style="margin:0">${esc(ad.note)}</p></section>`).join('')}</div>
    <div class="row" style="margin-bottom:16px">
      <label class="row"><span class="muted">${te('phase')}</span><select id="ph"><option value="all">${te('all')}</option>${A.phases.map(p => `<option ${p === aPhase ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
      <label class="row"><span class="muted">${te('adapter')}</span><select id="ad">${A.adapters.map(ad => `<option value="${ad.id}" ${ad.id === aAd ? 'selected' : ''}>${esc(ad.name)}</option>`).join('')}</select></label>
    </div>
    <div class="grid">${list.map(a => { const c = a.cmd[aAd], v = verifiedCmd(a); return `<article class="act">
      <div class="row" style="justify-content:space-between"><h3>${esc(a.title)}</h3>${mBadge(a.maturity)}</div>
      <p class="muted" style="margin:4px 0 10px">${esc(a.phase)} · ${esc(a.role)}</p>
      <div class="cmd"><code>${esc(c)}</code>${v ? `<button class="copy" data-c="${esc(v)}">${te('copy')}</button>` : ''}</div>
      <dl><dt>${te('pre')}</dt><dd>${li(a.pre)}</dd><dt>${te('out')}</dt><dd>${li(a.out)}</dd><dt>${te('inv')}</dt><dd>${li(a.inv)}</dd><dt>${te('val')}</dt><dd>${li(a.val)}</dd></dl>
    </article>`; }).join('')}</div>`;
  document.getElementById('ph').onchange = e => { aPhase = e.target.value; aktionen(); };
  document.getElementById('ad').onchange = e => { aAd = e.target.value; aktionen(); };
  main.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.c); b.textContent = t('copied'); } catch (e) { b.textContent = t('copyFail'); }
  });
}

/* ---------- Maturity ---------- */
function reife() {
  main.innerHTML = `<h1>${te('matTitle')}</h1>
    <p class="lead">${te('matLead', { d: fmtDate(D.meta.stand), t: D.meta.releaseBinding })}</p>
    <div class="grid" style="margin-bottom:28px">${D.meta.maturity.map(m => `<section class="panel">${mBadge(m.id)}<p style="margin:10px 0 0">${esc(m.text)}</p></section>`).join('')}</div>
    <h2>${te('caps')}</h2>
    <table class="stack"><thead><tr><th>${te('area')}</th><th>${te('capability')}</th><th>${te('maturity')}</th><th>${te('note')}</th></tr></thead>
    <tbody>${D.capabilities.map(c => `<tr><td>${esc(c.area)}</td><td>${esc(c.name)}</td><td>${mBadge(c.m)}</td><td>${esc(c.note)}</td></tr>`).join('')}</tbody></table>
    <h2 style="margin-top:36px">${te('labLevels')}</h2>
    <div class="grid">${D.meta.labLevels.map(l => `<section class="panel"><h3>${te('level', { id: l.id, n: l.name })}</h3><p>${esc(l.text)}</p><span class="badge">${esc(l.status)}</span></section>`).join('')}</div>`;
}

/* ---------- Progress ---------- */
const exportText = () => JSON.stringify(academyProgress.toV1(S, D.meta.curriculum, today()), null, 1);
function fortschritt(msg) {
  const days = [...Array(14)].map((_, i) => addDays(today(), i - 13));
  const max = Math.max(goal(), ...days.map(d => S.days[d] || 0));
  const totalQ = Object.values(S.quiz).reduce((a, r) => a + r.n, 0), okQ = Object.values(S.quiz).reduce((a, r) => a + r.ok, 0);
  const dshort = d => new Date(...d.split('-').map((x, i) => i === 1 ? x - 1 : +x)).toLocaleDateString(U.locale, { day: 'numeric', month: 'numeric' });
  main.innerHTML = `<h1>${te('progTitle')}</h1>
    <p class="lead">${te('progLead')}</p>
    ${storageOk ? '' : `<p class="note">${te('storageOff')}</p>`}
    ${msg ? `<p class="note">${esc(msg)}</p>` : ''}
    <div class="grid">
      <section class="panel"><h3>${te('chapters')}</h3>${D.chapters.filter(c => c.lessons).map(c => { const p = chapterProgress(c); return `<p style="margin:12px 0 4px">${c.n} · ${esc(c.title)} <b style="float:right">${p} %</b></p><div class="bar"><i style="width:${p}%"></i></div>`; }).join('')}
        <p class="muted" style="margin-top:14px">${te('stats', { a: Object.keys(S.read).length, b: lessons().length, c: okQ, d: totalQ, e: Object.values(S.scen).filter(Boolean).length, f: D.scenarios.length })}</p></section>
      <section class="panel"><h3>${te('last14')}</h3>${days.map(d => `<div class="row" style="flex-wrap:nowrap;gap:8px;margin:4px 0"><span class="muted" style="width:52px;font-size:13px">${esc(dshort(d))}</span><div class="bar" style="flex:1"><i style="width:${(S.days[d] || 0) / max * 100}%"></i></div><span style="width:24px;font-size:13px;text-align:right">${S.days[d] || 0}</span></div>`).join('')}
        <label class="row" style="margin-top:14px"><span class="muted">${te('dailyGoal')}</span><select id="goal">${[4, 6, 8, 10, 12, 16].map(n => `<option ${n === goal() ? 'selected' : ''}>${n}</option>`).join('')}</select><span class="muted">${te('points')}</span></label></section>
    </div>
    <h2 style="margin-top:32px">${te('backup')}</h2>
    <div class="grid">
      <section class="panel"><h3>${te('export')}</h3><textarea id="ex" rows="5" style="width:100%" readonly>${esc(exportText())}</textarea><div class="row" style="margin-top:10px"><button id="cp">${te('copy')}</button></div></section>
      <section class="panel"><h3>${te('import')}</h3><textarea id="im" rows="5" style="width:100%" placeholder="${te('importPh')}"></textarea>
        <div class="row" style="margin-top:10px"><button class="pri" id="imb">${te('apply')}</button><label class="btn">${te('chooseFile')}<input type="file" id="imf" accept=".json,application/json" hidden></label></div></section>
    </div>
    <div class="row" style="margin-top:24px"><button id="rs">${te('reset')}</button></div>`;
  document.getElementById('goal').onchange = e => { S.goal = +e.target.value; save(); fortschritt(); };
  document.getElementById('cp').onclick = async e => { try { await navigator.clipboard.writeText(exportText()); e.target.textContent = t('copied'); } catch (x) { document.getElementById('ex').select(); e.target.textContent = t('copySelect'); } };
  const doImport = txt => {
    try {
      S = Object.assign(blank(), academyProgress.importAny(JSON.parse(txt))); save(); fortschritt(t('imported'));
    } catch (e) { fortschritt(t('importBad')); }
  };
  document.getElementById('imb').onclick = () => doImport(document.getElementById('im').value);
  document.getElementById('imf').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(doImport); };
  document.getElementById('rs').onclick = () => {
    const d = document.createElement('div');
    d.className = 'dlg';
    d.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="dh"><h3 id="dh">${te('resetQ')}</h3><p>${te('resetText')}</p><div class="row"><button class="pri" id="dy">${te('resetDo')}</button><button id="dn">${te('cancel')}</button></div></div>`;
    document.body.append(d);
    d.querySelector('#dn').onclick = () => d.remove();
    d.querySelector('#dy').onclick = () => { S = blank(); save(); d.remove(); fortschritt(t('resetDone')); };
    d.querySelector('#dn').focus();
  };
}

/* ---------- Boot ---------- */
async function init() {
  const el = document.getElementById('loading');
  try { const saved = localStorage.getItem(LKEY); if (LANGS.includes(saved)) lang = saved; } catch (e) { }
  try {
    D = await loadLang(lang, (a, b) => { el.textContent = `Loading … ${a}/${b}`; });
  } catch (e) {
    el.textContent = 'The content could not be loaded. To run locally, open it through a web server (e.g. python3 -m http.server). / Inhalte konnten nicht geladen werden.';
    return;
  }
  U = D.ui;
  load();
  applyChrome();
  document.getElementById('lang').onclick = () => setLang(lang === 'en' ? 'de' : 'en');
  window.addEventListener('hashchange', route);
  route();
}
init();
}
