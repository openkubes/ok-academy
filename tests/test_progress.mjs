// Acceptance: existing okot.v1 progress migrates to progress/v1 (schema-valid) and back without loss.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const P = require('../editions/web/app/progress.js');
const R = new URL('..', import.meta.url).pathname;
const legacy = JSON.parse(fs.readFileSync(R + 'tests/fixtures/progress-okot-v1.json', 'utf8'));
const v1 = P.toV1(legacy, '0.2.0', '2026-12-12');
fs.writeFileSync('/tmp/progress-v1.json', JSON.stringify(v1));
execFileSync('python3', [R + 'tools/validate_json.py', R + 'schemas/progress.schema.json', '/tmp/progress-v1.json'], { stdio: 'inherit' });
const back = P.fromV1(v1);
// Keep progress earned before retirement, without crediting replacement questions.
const previous = structuredClone(legacy);
for (const id of ['q02', 'q04', 'q19', 'q25']) previous.quiz[id] = { n: 2, ok: 1, last: true };
assert.deepEqual(P.importAny(previous), previous);
assert.deepEqual(P.fromV1(P.toV1(previous, '0.3.0', '2026-12-27')), previous);
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const same = JSON.stringify(canon(back)) === JSON.stringify(canon(legacy));
const viaImport = JSON.stringify(canon(P.importAny(legacy))) === JSON.stringify(canon(legacy));
let rejected = false; try { P.importAny({ foo: 1 }); } catch (e) { rejected = true; }
console.log(`progress: v1 schema ok, round trip ${same ? 'ok' : 'FAILED'}, legacy import ${viaImport ? 'ok' : 'FAILED'}, foreign input ${rejected ? 'rejected' : 'ACCEPTED'}`);
process.exit(same && viaImport && rejected ? 0 : 1);
