// Convert an exported okot.v1 progress file to openkubes.academy/progress/v1:
//   node tools/migrate-progress.mjs old.json > progress-v1.json
import fs from 'node:fs';
import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)('../editions/web/app/progress.js');
const versions = fs.readFileSync(new URL('../versions.yaml', import.meta.url), 'utf8');
const curriculum = (versions.match(/^curriculum:\s*([^\s#]+)/m) || [])[1] || 'unknown';
const S = P.importAny(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
process.stdout.write(JSON.stringify(P.toV1(S, curriculum), null, 1) + '\n');
