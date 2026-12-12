// Acceptance: the web edition, fed only from the built bundles, presents exactly the v0.2.0 content.
// Expected, documented differences: neutral maturity ids, adapter ids, app version 0.2.0 -> 0.3.0,
// audience moved from meta to edition texts and changed to the public-preview label; legal/storage texts added, chapter "state" text derived from status.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { adapt } = require('../editions/web/app/adapt.js');
const R = new URL('..', import.meta.url).pathname;
const rd = p => JSON.parse(fs.readFileSync(R + p, 'utf8'));
const MAT = { qualifiziert: 'qualified', implementiert: 'implemented', experimentell: 'experimental', geplant: 'planned' };
const AD = { make: 'make-oklab', ok: 'ok-cli' };
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const eq = (a, b, what) => { const x = JSON.stringify(canon(a)), y = JSON.stringify(canon(b)); if (x !== y) { fail++; console.error('MISMATCH', what); let i = 0; while (x[i] === y[i]) i++; console.error('  bundle :', x.slice(Math.max(0, i - 80), i + 120)); console.error('  v0.2.0 :', y.slice(Math.max(0, i - 80), i + 120)); } else ok++; };
let ok = 0, fail = 0;
const config = rd('editions/web/config.json');
for (const lang of ['en', 'de']) {
  const fx = n => rd(`tests/fixtures/v0.2.0/${lang}/${n}.json`);
  const V = adapt(rd(`dist/academy.${lang}.json`), rd(`editions/web/i18n/${lang}.json`), config);
  // meta
  const fm = fx('meta');
  eq(V.meta.maturity, fm.maturity.map(m => ({ ...m, id: MAT[m.id] })), `${lang} meta.maturity`);
  eq(V.meta.labLevels, fm.labLevels, `${lang} meta.labLevels`);
  eq([V.meta.releaseBinding, V.meta.stand, V.meta.dailyGoal, V.meta.points, V.meta.title],
     [fm.releaseBinding, fm.stand, fm.dailyGoal, fm.points, fm.title], `${lang} meta scalars`);
  // chapters + lessons
  const fc = fx('chapters').map(c => { const o = { ...c }; delete o.state; if (o.lessons) o.lessons = o.lessons.map(l => ({ ...l, blocks: l.blocks.map(b => b.m ? { ...b, m: MAT[b.m] } : b) })); return o; });
  eq(V.chapters, fc, `${lang} chapters`);
  eq(V.chapters.map(c => !!c.lessons), fx('chapters').map(c => ['complete', 'vollständig'].includes(c.state)), `${lang} chapter state`);
  // practice
  eq(V.cards, fx('cards'), `${lang} cards`); eq(V.quiz, fx('quiz'), `${lang} quiz`); eq(V.scenarios, fx('scenarios'), `${lang} scenarios`);
  // actions
  const fa = fx('actions');
  eq(V.actions.adapters, fa.adapters.map(a => ({ ...a, id: AD[a.id], status: MAT[a.status] })), `${lang} adapters`);
  eq(V.actions.phases, fa.phases, `${lang} phases`);
  eq(V.actions.actions.map(a => { const o = { ...a }; delete o.verified; return o; }),
     fa.actions.map(a => ({ ...a, maturity: MAT[a.maturity], cmd: { 'make-oklab': a.cmd.make, 'ok-cli': a.cmd.ok } })), `${lang} actions`);
  // verified copy targets equal v0.2.0's copyable commands
  eq(V.actions.actions.map(a => a.verified['make-oklab']), fa.actions.map(a => a.cmd.make.startsWith('make ') && !a.cmd.make.includes('(') ? a.cmd.make : a.cmd.make.split(' (')[0]), `${lang} verified make commands`);
  eq(V.actions.actions.map(a => a.verified['ok-cli']), fa.actions.map(() => null), `${lang} no ok-cli commands`);
  // capabilities, ui, diagrams
  eq(V.capabilities, fx('capabilities').map(c => ({ ...c, m: MAT[c.m] })), `${lang} capabilities`);
  const ui = { ...V.ui }; for (const k of ['audience', 'imprint', 'privacy', 'storageNote']) delete ui[k]; eq(ui, fx('ui'), `${lang} ui texts`);
  eq(V.flow.map(l => [l.label, l.steps]), [['Management', ['init', 'bootstrap', 'status']], ['Administrator', ['commission', 'authorize']],
    ['Workload', ['init', 'reserve', 'enroll', 'provision', 'register-guard', 'protect', 'lifecycle-status']], ['Day-2', ['scale-out', 'upgrade', 'reset', 'destroy']]], `${lang} flow diagram`);
}
console.log(`roundtrip v0.2.0: ${ok} ok, ${fail} mismatches`);
process.exit(fail ? 1 : 0);
