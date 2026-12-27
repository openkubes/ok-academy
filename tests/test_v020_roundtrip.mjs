// Acceptance: no content of trainer v0.2.0 is lost. The web edition, fed only from the built bundles, presents
// every v0.2.0 item under the same id. An item may differ from v0.2.0, and an item may be new, only if
// tests/fixtures/content-changes.json lists it with its finding, the fields allowed to change and the SHA-256 of the
// approved new value per language. Any other or later edit of an approved id fails until the list is updated on purpose
// (node tests/test_v020_roundtrip.mjs --record rewrites fields and hashes, keeping the findings).
// Always expected: neutral maturity ids, adapter ids, app version, audience label, legal/storage texts.
import fs from 'node:fs';
import crypto from 'node:crypto';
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
const RECORD = process.argv.includes('--record');
const sha = v => crypto.createHash('sha256').update(JSON.stringify(canon(v))).digest('hex');
const diffFields = (a, b) => (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a))
  ? [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => !same(a[k], b[k])).sort() : ['value'];
let ok = 0, changed = 0, added = 0, retired = 0, fail = 0, LANG = '';
const usedChanged = new Set(), usedAdded = new Set(), usedRetired = new Set();
const rec = { changed: {}, added: {} };
function item(key, now, before) {
  if (now === undefined) {
    // A retired item is withheld on purpose (its id stays reserved; learner progress keeps it).
    if (allow.retired?.[key]) { retired++; usedRetired.add(key); return; }
    fail++; console.error('LOST', key); return;
  }
  if (same(now, before)) { ok++; return; }
  const fields = diffFields(now, before), e = allow.changed[key];
  if (RECORD) { const r = rec.changed[key] ||= { finding: e?.finding || 'UNSET', fields: [], sha256: {} };
    r.fields = [...new Set([...r.fields, ...fields])].sort(); r.sha256[LANG] = sha(now); return; }
  if (!e) { fail++; console.error('UNLISTED CHANGE', key); return; }
  const bad = fields.filter(f => !e.fields.includes(f));
  if (bad.length) { fail++; console.error('CHANGE OUTSIDE APPROVED FIELDS', key, bad.join(',')); return; }
  if (e.sha256?.[LANG] !== sha(now)) { fail++; console.error('CHANGED AFTER APPROVAL (hash differs)', key, LANG); return; }
  changed++; usedChanged.add(key);
}
let NOWITEM = null;
function extra(key) {
  const e = allow.added[key];
  if (RECORD) { const r = rec.added[key] ||= { finding: e?.finding || 'UNSET', sha256: {} }; r.sha256[LANG] = sha(NOWITEM); return; }
  if (!e) { fail++; console.error('UNLISTED ADDITION', key); return; }
  if (e.sha256?.[LANG] !== sha(NOWITEM)) { fail++; console.error('ADDED ITEM CHANGED AFTER APPROVAL (hash differs)', key, LANG); return; }
  added++; usedAdded.add(key);
}
function byId(list, fixture, kind, lang, idf = x => x.id) {
  const now = new Map(list.map(x => [idf(x), x]));
  for (const x of fixture) item(`${kind}.${idf(x)}`, now.get(idf(x)), x);
  const known = new Set(fixture.map(idf));
  for (const x of list) if (!known.has(idf(x))) { NOWITEM = x; extra(`${kind}.${idf(x)}`); }
}
const OK_CLI_MAPPED = ['destroy', 'lifecycle-status', 'mgmt-bootstrap', 'mgmt-destroy', 'mgmt-init', 'mgmt-status', 'upgrade', 'wl-bootstrap', 'wl-init'];
const config = rd('editions/web/config.json');
for (const lang of ['en', 'de']) {
  LANG = lang;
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
  // q25 shipped after the v0.2.0 baseline, so byId cannot detect its loss.
  for (const id of ['q25']) {
    const key = 'quiz.' + id;
    if (!allow.retired?.[key]?.trim() || V.quiz.some(q => q.id === id)) {
      fail++; console.error('MISSING RETIREMENT OR REUSED QUIZ ID', lang, key);
    } else usedRetired.add(key);
  }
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
  // Explicit command-mapping assertions (not covered by the allowlist): the exact copyable Make commands,
  // each verified against the pinned ok-lab commit, and no ok CLI mapping at all.
  const MAKE = { 'mgmt-init': 'make init WORKSPACE=~/openkubes/mgmt', 'mgmt-bootstrap': 'make bootstrap', 'mgmt-status': 'make status',
    'mgmt-destroy': 'make destroy', commission: 'make commission', authorize: 'make authorize WORKLOAD=<workspace>',
    'wl-init': 'make init WORKSPACE=~/openkubes/cluster-a MANAGEMENT=~/openkubes/mgmt', 'wl-bootstrap': 'make bootstrap',
    reserve: 'make reserve', enroll: 'make enroll', provision: 'make provision', 'register-guard': 'make register-guard',
    protect: 'make protect', 'lifecycle-status': 'make lifecycle-status', 'scale-out': 'make scale-out', upgrade: 'make upgrade',
    reset: 'make reset', destroy: 'make destroy', 'scale-in': 'make scale-in' };
  const verifiedMake = Object.fromEntries(V.actions.actions.map(a => [a.id, a.verified['make-oklab']]));
  if (same(verifiedMake, MAKE)) ok++; else { fail++; console.error('MAKE MAPPINGS DIFFER', lang, JSON.stringify(verifiedMake)); }
  // OK CLI v1.2.0 (finding CLI-1.2.0): exactly these actions are mapped, bound to the published source, no qualified release.
  const okMapped = V.actions.actions.filter(a => a.verified['ok-cli'] !== null).map(a => a.id).sort();
  if (same(okMapped, OK_CLI_MAPPED)) ok++; else { fail++; console.error('OK CLI MAPPINGS DIFFER', lang, okMapped.join(',')); }
  const okcli = rd(`dist/academy.${lang}.json`).contracts.adapters.find(a => a.id === 'ok-cli');
  if (okcli.interface.ref === '1f38b2da92275930a4aea453ae4cfb96a0e95d36' && okcli.interface.qualifiedRelease === 'ok-byoh-v1.2.4') ok++;
  else { fail++; console.error('OK CLI INTERFACE REFERENCE DIFFERS', lang); }
  const make = rd(`dist/academy.${lang}.json`).contracts.adapters.find(a => a.id === 'make-oklab');
  if (make.interface.ref === 'a651bf345744df148cfb7f6dc88de6dc4e3e4f59' && make.interface.qualifiedRelease === null) ok++;
  else { fail++; console.error('MAKE INTERFACE REFERENCE DIFFERS', lang); }
}
if (RECORD) {
  const out = { ...allow, changed: Object.fromEntries(Object.entries(rec.changed).sort()), added: Object.fromEntries(Object.entries(rec.added).sort()) };
  fs.writeFileSync(R + 'tests/fixtures/content-changes.json', JSON.stringify(out, null, 1) + '\n');
  console.log(`recorded ${Object.keys(rec.changed).length} changed and ${Object.keys(rec.added).length} added items`); process.exit(0);
}
for (const k of Object.keys(allow.changed)) if (!usedChanged.has(k)) { fail++; console.error('STALE ALLOWLIST ENTRY (not changed)', k); }
for (const k of Object.keys(allow.added)) if (!usedAdded.has(k)) { fail++; console.error('STALE ALLOWLIST ENTRY (not added)', k); }
for (const k of Object.keys(allow.retired || {})) if (!usedRetired.has(k)) { fail++; console.error('STALE ALLOWLIST ENTRY (not retired)', k); }
console.log(`no content loss vs v0.2.0: ${ok} unchanged, ${changed} documented changes, ${added} documented additions, ${retired} documented retirements, ${fail} failures (en+de)`);
process.exit(fail ? 1 : 0);
