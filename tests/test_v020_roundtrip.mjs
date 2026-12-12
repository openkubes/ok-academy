// Acceptance: no content of trainer v0.2.0 is lost. The web edition, fed only from the built bundles, presents
// every v0.2.0 item under the same id. An item may differ from v0.2.0, and an item may be new, only if
// tests/fixtures/content-changes.json lists it with its reason (review finding). Unlisted differences fail.
// Always expected: neutral maturity ids, adapter ids, app version, audience label, legal/storage texts.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { adapt } = require('../editions/web/app/adapt.js');
const R = new URL('..', import.meta.url).pathname;
const rd = p => JSON.parse(fs.readFileSync(R + p, 'utf8'));
const MAT = { qualifiziert: 'qualified', implementiert: 'implemented', experimentell: 'experimental', geplant: 'planned' };
const AD = { make: 'make-oklab', ok: 'ok-cli' };
const CAP_IDS = ['cli-talos-kubevirt-up', 'byoh-lifecycle-make', 'byoh-standalone-management', 'byoh-day0-workload', 'byoh-host-preparation',
  'byoh-scale-out', 'byoh-workload-upgrade', 'byoh-scale-in', 'byoh-management-reinstall', 'byoh-multi-workload',
  'byoh-ha-3-2', 'byoh-arm64-hosts', 'cli-byoh-commands', 'cli-universal-installer', 'ops-audit-collector', 'ops-clean-state'];
const allow = rd('tests/fixtures/content-changes.json');
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
let ok = 0, changed = 0, added = 0, fail = 0;
const usedChanged = new Set(), usedAdded = new Set();
function item(key, now, before) {
  if (now === undefined) { fail++; console.error('LOST', key); return; }
  if (same(now, before)) { ok++; return; }
  if (allow.changed[key]) { changed++; usedChanged.add(key); return; }
  fail++; console.error('UNLISTED CHANGE', key);
}
function extra(key) { if (allow.added[key]) { added++; usedAdded.add(key); } else { fail++; console.error('UNLISTED ADDITION', key); } }
function byId(list, fixture, kind, lang, idf = x => x.id) {
  const now = new Map(list.map(x => [idf(x), x]));
  for (const x of fixture) item(`${kind}.${idf(x)}`, now.get(idf(x)), x);
  const known = new Set(fixture.map(idf));
  for (const x of list) if (!known.has(idf(x))) extra(`${kind}.${idf(x)}`);
}
const config = rd('editions/web/config.json');
for (const lang of ['en', 'de']) {
  const fx = n => rd(`tests/fixtures/v0.2.0/${lang}/${n}.json`);
  const V = adapt(rd(`dist/academy.${lang}.json`), rd(`editions/web/i18n/${lang}.json`), config);
  const fm = fx('meta');
  byId(V.meta.maturity, fm.maturity.map(m => ({ ...m, id: MAT[m.id] })), 'maturity', lang);
  byId(V.meta.labLevels, fm.labLevels, 'labLevel', lang);
  item('meta.scalars', [V.meta.releaseBinding, V.meta.stand, V.meta.dailyGoal, V.meta.points, V.meta.title],
    [fm.releaseBinding, fm.stand, fm.dailyGoal, fm.points, fm.title]);
  const fc = fx('chapters');
  for (const c of fc) {
    const now = V.chapters.find(x => x.n === c.n);
    item(`chapter.${c.n}.meta`, now && { title: now.title, objectives: now.objectives, topics: now.topics },
      { title: c.title, objectives: c.objectives, topics: c.topics });
    for (const l of c.lessons || []) {
      const ln = (now.lessons || []).find(x => x.id === l.id);
      item(`lesson.${l.id}`, ln, { ...l, blocks: l.blocks.map(b => b.m ? { ...b, m: MAT[b.m] } : b) });
    }
  }
  byId(V.cards, fx('cards'), 'card', lang);
  byId(V.quiz, fx('quiz'), 'quiz', lang);
  byId(V.scenarios, fx('scenarios'), 'scenario', lang);
  const fa = fx('actions');
  byId(V.actions.adapters, fa.adapters.map(a => ({ ...a, id: AD[a.id], status: MAT[a.status] })), 'adapter', lang);
  item('phases', V.actions.phases, fa.phases);
  byId(V.actions.actions.map(a => { const o = { ...a }; delete o.verified; return o; }),
    fa.actions.map(a => ({ ...a, maturity: MAT[a.maturity], cmd: { 'make-oklab': a.cmd.make, 'ok-cli': a.cmd.ok } })), 'action', lang);
  const bundle = rd(`dist/academy.${lang}.json`);
  const capNow = bundle.capabilities.map(c => ({ id: c.id, area: c.area, name: c.name, m: c.maturity, note: c.note }));
  byId(capNow, fx('capabilities').map((c, i) => ({ id: CAP_IDS[i], ...c, m: MAT[c.m] })), 'capability', lang);
  const ui = { ...V.ui }; for (const k of ['audience', 'imprint', 'privacy', 'storageNote']) delete ui[k];
  const fui = fx('ui');
  for (const k of Object.keys(fui)) {
    if (k === 'fig') for (const f of Object.keys(fui.fig)) item(`ui.fig.${f}`, ui.fig[f], fui.fig[f]);
    else item(`ui.${k}`, ui[k], fui[k]);
  }
  const flow0 = { management: ['init', 'bootstrap', 'status'], administrator: ['commission', 'authorize'],
    workload: ['init', 'reserve', 'enroll', 'provision', 'register-guard', 'protect', 'lifecycle-status'], day2: ['scale-out', 'upgrade', 'reset', 'destroy'] };
  for (const ln of V.flow) item(`flow.${ln.phase}`, ln.steps, flow0[ln.phase]);
}
for (const k of Object.keys(allow.changed)) if (!usedChanged.has(k)) { fail++; console.error('STALE ALLOWLIST ENTRY (not changed)', k); }
for (const k of Object.keys(allow.added)) if (!usedAdded.has(k)) { fail++; console.error('STALE ALLOWLIST ENTRY (not added)', k); }
console.log(`no content loss vs v0.2.0: ${ok} unchanged, ${changed} documented changes, ${added} documented additions, ${fail} failures (en+de)`);
process.exit(fail ? 1 : 0);
