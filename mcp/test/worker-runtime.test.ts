// Tests in the real Cloudflare Workers runtime (workerd, started by `wrangler dev` / Miniflare), against the exact bundle that
// `wrangler deploy --dry-run --outdir build-worker` produces from wrangler.toml. Run: npm run test:worker
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { unstable_dev } from 'wrangler';
import { SUPPORTED_PROTOCOL_VERSIONS, LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/sdk/types.js';
import { suite, connect, manifest } from './contract.js';
// @ts-expect-error plain ESM script without type declarations
import { smoke } from '../../scripts/smoke.mjs';
import { MAX_REQUEST_BYTES, MAX_RESPONSE_BYTES, TOOL_NAMES } from '../src/core/index.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCRIPT = join(ROOT, 'build-worker', 'index.js');
const TOML = readFileSync(join(ROOT, 'wrangler.toml'), 'utf8');
const COMPAT = /^compatibility_date = "([\d-]+)"/m.exec(TOML)![1];
const ORIGIN = 'https://chatgpt.com';

// Each scenario runs `wrangler dev` (local workerd) on a copy of the real wrangler.toml whose `main` is the
// prebuilt bundle (no re-bundling), with only the rate limit, allowed origins or bundle bytes varied.
async function worker(opts: { script?: string; limit?: number; origins?: string } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'academy-mcp-'));
  writeFileSync(join(dir, 'index.js'), opts.script ?? readFileSync(SCRIPT, 'utf8'));
  const toml = TOML
    .replace(/^main = .*$/m, 'main = "index.js"\nno_bundle = true')
    .replace(/^ALLOWED_ORIGINS = .*$/m, `ALLOWED_ORIGINS = "${opts.origins ?? ORIGIN}"`)
    .replace(/simple = \{ limit = \d+, period = 60 \}/, `simple = { limit = ${opts.limit ?? 100000}, period = 60 }`);
  writeFileSync(join(dir, 'wrangler.toml'), toml);
  const w = await unstable_dev(join(dir, 'index.js'), {
    config: join(dir, 'wrangler.toml'), local: true, ip: '127.0.0.1', port: 0, logLevel: 'log',
    experimental: { disableExperimentalWarning: true }
  });
  return { url: `http://${w.address}:${w.port}`, stop: () => w.stop() };
}

let main: { url: string; stop: () => Promise<void> };
let base: string;
before(async () => {
  main = await worker();
  base = main.url;
});
after(async () => { await main.stop(); });

describe('worker configuration', () => {
  test('wrangler.toml: workers.dev only, no previews, no logs, only the rate-limit binding', () => {
    assert.match(TOML, /^preview_urls = false$/m);
    assert.match(TOML, /\[observability\]\nenabled = false/);
    assert.match(TOML, /\[observability\.logs\]\nenabled = false/);
    assert.match(TOML, /^upload_source_maps = false$/m);
    assert.match(TOML, /^workers_dev = true$/m, 'phase 1: the workers.dev address only');
    assert.doesNotMatch(TOML, /^\s*(routes|route)\s*=/m, 'no custom domain or zone route');
    for (const banned of ['durable_objects', 'kv_namespaces', 'd1_databases', 'r2_buckets', 'queues', 'services', 'secrets']) {
      assert.doesNotMatch(TOML, new RegExp(`^\\s*\\[\\[?${banned}`, 'm'), banned);
    }
    assert.match(TOML, /^ALLOWED_ORIGINS = ""$/m, 'browser origins are off unless the Product Owner adds them');
  });
});

suite('Workers runtime (workerd)', async () => ({ client: await connect(`${base}/mcp`), close: async () => undefined }));

describe('Workers runtime: protocol and transport', () => {
  const post = (body: unknown, headers: Record<string, string> = {}) => fetch(`${base}/mcp`, {
    method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }
  });
  const init = (v: string) => ({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: v, capabilities: {}, clientInfo: { name: 't', version: '0' } } });

  for (const v of SUPPORTED_PROTOCOL_VERSIONS) {
    test(`initialize with protocol ${v} is answered with ${v}`, async () => {
      const r = await post(init(v));
      assert.equal(r.status, 200);
      const j = await r.json();
      assert.equal(j.result.protocolVersion, v);
      assert.equal(j.result.serverInfo.name, 'openkubes-academy');
      assert.equal(r.headers.get('mcp-session-id'), null, 'stateless');
    });
  }
  test(`an unknown protocol version is answered with the latest (${LATEST_PROTOCOL_VERSION})`, async () => {
    assert.equal((await (await post(init('1999-01-01'))).json()).result.protocolVersion, LATEST_PROTOCOL_VERSION);
  });
  test('an unsupported MCP-Protocol-Version header is rejected with 400', async () => {
    const r = await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, { 'mcp-protocol-version': '1999-01-01' });
    assert.equal(r.status, 400);
  });
  test('tools/list over raw HTTP lists the nine read-only tools', async () => {
    const j = await (await post({ jsonrpc: '2.0', id: 3, method: 'tools/list' }, { 'mcp-protocol-version': LATEST_PROTOCOL_VERSION })).json();
    assert.deepEqual(j.result.tools.map((t: any) => t.name).sort(), [...TOOL_NAMES].sort());
    assert.ok(j.result.tools.every((t: any) => t.annotations.readOnlyHint === true));
  });
  test('Origin: foreign 403, allowed 200, none 200', async () => {
    assert.equal((await post(init(LATEST_PROTOCOL_VERSION), { origin: 'https://evil.example' })).status, 403);
    assert.equal((await post(init(LATEST_PROTOCOL_VERSION), { origin: ORIGIN })).status, 200);
    assert.equal((await post(init(LATEST_PROTOCOL_VERSION))).status, 200);
  });
  test('GET/DELETE 405, other paths 404, /healthz ok', async () => {
    assert.equal((await fetch(`${base}/mcp`)).status, 405);
    assert.equal((await fetch(`${base}/mcp`, { method: 'DELETE' })).status, 405);
    assert.equal((await fetch(`${base}/x`)).status, 404);
    assert.deepEqual(await (await fetch(`${base}/healthz`)).json(), { status: 'ok', server: 'openkubes-academy', curriculum: '0.3.0' });
  });
  test('request limit: one byte over 64 KiB is 413, at the limit is accepted', async () => {
    const make = (n: number) => { const s = JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'ping', params: { p: '' } }); return s.replace('"p":""', `"p":"${'x'.repeat(n - s.length)}"`); };
    assert.equal(new TextEncoder().encode(make(MAX_REQUEST_BYTES)).byteLength, MAX_REQUEST_BYTES);
    assert.equal((await post(make(MAX_REQUEST_BYTES))).status, 200);
    assert.equal((await post(make(MAX_REQUEST_BYTES + 1))).status, 413);
  });
  test('response limit: the largest real responses stay within 256 KiB', async () => {
    let largest = 0;
    for (const lang of ['en', 'de']) for (const name of TOOL_NAMES) {
      const r = await post({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name, arguments: name === 'get_lesson' ? { lang, lessonId: '1.9' } : { lang } } });
      largest = Math.max(largest, (await r.arrayBuffer()).byteLength);
    }
    assert.ok(largest > 10_000 && largest <= MAX_RESPONSE_BYTES, `largest ${largest}`);
  });

});

describe('Workers runtime: rate limiting binding', () => {
  test('requests over the limit get 429 with Retry-After; nothing is served from the limiter', async () => {
    const limited = await worker({ limit: 5 });
    const url = limited.url;
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 8; i++) {
        const r = await fetch(`${url}/mcp`, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: i, method: 'ping' }), headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' } });
        statuses.push(r.status);
        if (r.status === 429) assert.equal(r.headers.get('retry-after'), '60');
        await r.arrayBuffer();
      }
      assert.deepEqual(statuses.slice(0, 5), [200, 200, 200, 200, 200]);
      assert.ok(statuses.slice(5).every(s => s === 429), statuses.join(','));
      assert.equal((await fetch(`${url}/healthz`)).status, 200, 'health is not rate limited');
    } finally { await limited.stop(); }
  });
});

describe('Workers runtime: integrity fails closed', () => {
  test('a bundle with one changed embedded byte answers 503 and serves no content', async () => {
    const original = readFileSync(SCRIPT, 'utf8');
    const tampered = original.replace('Orientierung', 'Orientierunk');
    assert.notEqual(tampered, original, 'the embedded German bundle was modified');
    const bad = await worker({ script: tampered });
    const url = bad.url;
    try {
      const r = await fetch(`${url}/mcp`, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }), headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' } });
      assert.equal(r.status, 503);
      assert.equal((await r.json()).error.message, 'Curriculum integrity check failed');
    } finally { await bad.stop(); }
  });
});

describe('public smoke test script (scripts/smoke.mjs)', () => {
  test('passes against the Worker in workerd', async () => {
    const lines: string[] = await smoke(base);
    assert.ok(lines.some(l => l.startsWith('initialize ok')));
    assert.ok(lines.some(l => l.startsWith('tools/list ok (9 read-only tools)')));
    assert.ok(lines.some(l => l.includes('curriculum 0.3.0')));
  });
  test('fails when the served curriculum is not the expected one', async () => {
    const other = { ...manifest, versions: { ...manifest.versions, curriculum: '9.9.9' } };
    await assert.rejects(smoke(base, other), /smoke: \/healthz reports/);
  });
  test('fails when the served bundle checksum differs from dist/manifest.json', async () => {
    const other = structuredClone(manifest);
    other.files['academy.de.json'].sha256 = '0'.repeat(64);
    await assert.rejects(smoke(base, other), /checksum differs/);
  });
});
