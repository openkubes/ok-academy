// Public smoke test with the official MCP client: health, POST-only transport, initialize, tools/list and
// tools/call, checked against the curriculum version and bundle checksums in ../dist/manifest.json.
// Usage: node scripts/smoke.mjs https://<worker-host>   (exit code 0 only if every check passes)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');
const TOOLS = ['get_curriculum_info', 'list_chapters', 'get_lesson', 'get_flashcards', 'get_quiz',
  'get_scenario', 'get_action_contract', 'get_maturity', 'get_references'];

function check(cond, message) { if (!cond) throw new Error(`smoke: ${message}`); }

export async function smoke(base, manifest = JSON.parse(readFileSync(join(DIST, 'manifest.json'), 'utf8'))) {
  const origin = base.replace(/\/+$/, '');
  const expected = manifest.versions.curriculum;
  const lines = [];

  const health = await fetch(`${origin}/healthz`);
  check(health.status === 200, `/healthz status ${health.status}`);
  const h = await health.json();
  check(h.server === 'openkubes-academy' && h.curriculum === expected, `/healthz reports ${JSON.stringify(h)}`);
  lines.push(`healthz ok (curriculum ${h.curriculum})`);

  const get = await fetch(`${origin}/mcp`);
  await get.arrayBuffer();
  check(get.status === 405, `GET /mcp status ${get.status}, expected 405`);
  lines.push('GET /mcp 405 ok');

  const client = new Client({ name: 'openkubes-academy-smoke', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(`${origin}/mcp`));
  await client.connect(transport); // initialize + notifications/initialized
  try {
    const info = client.getServerVersion();
    check(info?.name === 'openkubes-academy', `initialize: server ${JSON.stringify(info)}`);
    check(!!client.getServerCapabilities()?.tools, 'initialize: no tools capability');
    check(transport.sessionId === undefined, 'initialize: server issued a session id (must be stateless)');
    lines.push(`initialize ok (${info.name} ${info.version}, protocol ${transport.protocolVersion ?? 'negotiated'})`);

    const { tools } = await client.listTools();
    check(JSON.stringify(tools.map(t => t.name).sort()) === JSON.stringify([...TOOLS].sort()), `tools/list: ${tools.map(t => t.name).join(', ')}`);
    check(tools.every(t => t.annotations?.readOnlyHint === true && t.annotations?.destructiveHint === false), 'tools/list: a tool is not read-only');
    lines.push(`tools/list ok (${tools.length} read-only tools)`);

    for (const lang of ['en', 'de']) {
      const r = await client.callTool({ name: 'get_curriculum_info', arguments: { lang, curriculumVersion: expected } });
      check(!r.isError, `tools/call get_curriculum_info ${lang}: ${r.content?.[0]?.text}`);
      const s = r.structuredContent;
      check(s.curriculum === expected && s.lang === lang, `tools/call get_curriculum_info ${lang}: curriculum ${s.curriculum}, lang ${s.lang}`);
      for (const l of ['en', 'de']) {
        const want = manifest.files[`academy.${l}.json`].sha256;
        check(s.integrity?.bundles?.[`academy.${l}.json`] === want, `served academy.${l}.json checksum differs from dist/manifest.json`);
      }
    }
    lines.push(`tools/call get_curriculum_info ok (curriculum ${expected}, en and de, bundle checksums match dist/manifest.json)`);

    const bad = await client.callTool({ name: 'get_lesson', arguments: { lang: 'en', lessonId: '9.9' } });
    check(bad.isError === true, 'tools/call get_lesson with an unknown id was not rejected');
    lines.push('tools/call rejects an unknown id ok');
  } finally {
    await client.close();
  }
  return lines;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const base = process.argv[2];
  if (!base || !/^https?:\/\//.test(base)) { console.error('usage: node scripts/smoke.mjs <https://host>'); process.exit(2); }
  smoke(base).then(lines => { for (const l of lines) console.log(l); console.log('smoke: PASS'); })
    .catch(e => { console.error(e instanceof Error ? e.message : String(e)); console.error('smoke: FAIL'); process.exit(1); });
}
