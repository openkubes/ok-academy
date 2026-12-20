// End-to-end tests with the official MCP client against the Node.js adapter and the Worker adapter.
// Expected values are read independently from ../dist, never from the server's own embedded copy.
import { test, before, after, describe } from 'node:test';
import { connect, suite, manifestText, manifest, texts, LANGS, type CallResult } from './contract.js';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { start } from '../src/node/server.js';
import worker from '../src/worker/index.js';
import { loadCurriculum, IntegrityError, TOOL_NAMES, MAX_REQUEST_BYTES, MAX_RESPONSE_BYTES, createHandler } from '../src/core/index.js';
import { connect as netConnect } from 'node:net';


// --- Node.js adapter over real HTTP -------------------------------------------------------------
let node: { server: Server; url: string };
const nodeOrigin = 'https://chatgpt.com';
before(async () => {
  process.env.ALLOWED_ORIGINS = nodeOrigin;
  const { server } = await start(0, '127.0.0.1');
  const a = server.address();
  node = { server, url: `http://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}` };
});
after(() => new Promise<void>(r => node.server.close(() => r())));

suite('Node.js adapter (HTTP)', async () => ({ client: await connect(`${node.url}/mcp`), close: async () => undefined }));

// --- Worker adapter, driven in-process through its fetch handler ------------------------------------
const workerEnv = { ALLOWED_ORIGINS: nodeOrigin };
const workerFetch = ((input: RequestInfo | URL, init?: RequestInit) => worker.fetch(new Request(input, init), workerEnv)) as typeof fetch;
suite('Worker adapter (fetch handler)', async () => ({ client: await connect('https://mcp.example.test/mcp', workerFetch), close: async () => undefined }));

// --- HTTP transport rules ------------------------------------------------------------------------
describe('HTTP transport', () => {
  const post = (body: string, headers: Record<string, string> = {}) => fetch(`${node.url}/mcp`, {
    method: 'POST', body,
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }
  });
  const init = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } } });

  test('stateless: no session id is issued', async () => {
    const r = await post(init);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('mcp-session-id'), null);
    assert.equal(r.headers.get('cache-control'), 'no-store');
  });
  test('GET and DELETE on /mcp are 405 with Allow: POST', async () => {
    for (const method of ['GET', 'DELETE']) {
      const r = await fetch(`${node.url}/mcp`, { method, headers: { accept: 'text/event-stream' } });
      assert.equal(r.status, 405, method);
      assert.equal(r.headers.get('allow'), 'POST');
    }
  });
  test('a foreign Origin is rejected with 403, an allowed one is served', async () => {
    assert.equal((await post(init, { origin: 'https://evil.example' })).status, 403);
    assert.equal((await post(init, { origin: nodeOrigin })).status, 200);
  });
  test('request bodies over the limit are rejected with 413', async () => {
    const big = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping', params: { pad: 'x'.repeat(MAX_REQUEST_BYTES) } });
    assert.equal((await post(big)).status, 413);
  });
  test('invalid JSON is a JSON-RPC parse error (400, -32700)', async () => {
    const r = await post('{nope');
    assert.equal(r.status, 400);
    assert.equal((await r.json()).error.code, -32700);
  });
  test('wrong content type is rejected', async () => {
    assert.equal((await post(init, { 'content-type': 'text/plain' })).status, 415);
  });
  test('other paths are 404; /healthz reports the curriculum', async () => {
    assert.equal((await fetch(`${node.url}/`)).status, 404);
    assert.deepEqual(await (await fetch(`${node.url}/healthz`)).json(), { status: 'ok', server: 'openkubes-academy', curriculum: '0.3.0' });
  });
});

// --- Manifest integrity --------------------------------------------------------------------------
describe('manifest integrity', () => {
  test('the real bundles pass', async () => {
    const c = await loadCurriculum(manifestText, texts);
    assert.deepEqual(c.languages, ['de', 'en']);
    assert.equal(c.version, '0.3.0');
    assert.ok(Object.isFrozen(c.bundles.en.chapters[0]), 'content is immutable');
  });
  const cases: [string, () => [string, Record<string, string>]][] = [
    ['one changed byte', () => [manifestText, { ...texts, de: texts.de.replace('OpenKubes', 'OpenKubez') }]],
    ['same length, different content', () => [manifestText, { ...texts, en: texts.en.replace('"0.3.0"', '"0.3.1"') }]],
    ['missing language', () => [manifestText, { en: texts.en }]],
    ['extra language', () => [manifestText, { ...texts, fr: texts.en }]],
    ['manifest with another checksum', () => [manifestText.replace(manifest.files['academy.en.json'].sha256, '0'.repeat(64)), texts]],
    ['wrong manifest format', () => [manifestText.replace('openkubes.academy/manifest/v1', 'other/v1'), texts]],
    ['manifest not JSON', () => ['{', texts]]
  ];
  for (const [name, make] of cases) {
    test(`fails closed: ${name}`, async () => {
      const [m, t] = make();
      await assert.rejects(loadCurriculum(m, t), IntegrityError);
    });
  }
});

// --- MCP-F01: request conversion never crashes the Node.js process ---------------------------------
/** Sends a raw HTTP/1.1 request line and returns the status code (0 if the connection closed without one). */
function raw(port: number, requestLine: string): Promise<number> {
  return new Promise(resolve => {
    const sock = netConnect(port, '127.0.0.1');
    let buf = '';
    sock.on('data', d => { buf += d.toString('latin1'); });
    sock.on('error', () => resolve(0));
    sock.on('close', () => resolve(Number(/^HTTP\/1\.1 (\d{3})/.exec(buf)?.[1] ?? 0)));
    sock.end(`${requestLine}\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n`);
  });
}

describe('MCP-F01: unexpected methods and request targets', () => {
  const port = () => Number(new URL(node.url).port);
  const cases: [string, string, number][] = [
    ['TRACE (forbidden by the Fetch Request constructor)', 'TRACE /mcp HTTP/1.1', 405],
    ['TRACE on another path', 'TRACE /healthz HTTP/1.1', 405],
    ['PROPFIND (unknown to MCP)', 'PROPFIND /mcp HTTP/1.1', 405],
    ['protocol-relative target "//"', 'GET // HTTP/1.1', 400],
    ['malformed absolute target', 'POST http://[::1/mcp HTTP/1.1', 400],
    ['asterisk target', 'OPTIONS * HTTP/1.1', 404]
  ];
  for (const [name, line, status] of cases) {
    test(`${name} -> ${status}, server keeps serving`, async () => {
      assert.equal(await raw(port(), line), status);
      const r = await fetch(`${node.url}/healthz`);
      assert.equal(r.status, 200);
      const c = await connect(`${node.url}/mcp`);
      assert.equal(((await c.callTool({ name: 'get_lesson', arguments: { lessonId: '0.1' } })) as CallResult).isError, undefined);
      await c.close();
    });
  }
  test('a burst of bad requests does not stop the process', async () => {
    const lines = ['TRACE /mcp HTTP/1.1', 'TRACK /mcp HTTP/1.1', 'GET // HTTP/1.1', 'POST http://[::1/mcp HTTP/1.1', 'CONNECT 127.0.0.1:1 HTTP/1.1'];
    await Promise.all(Array.from({ length: 20 }, (_, i) => raw(port(), lines[i % lines.length])));
    assert.equal((await fetch(`${node.url}/healthz`)).status, 200);
  });
});

// --- MCP-F02: the size limit covers the complete HTTP response body --------------------------------
describe('MCP-F02: response size limit', () => {
  const body = (id: number, name: string, args: Record<string, unknown>) => JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const req = (b: string) => new Request('https://mcp.example.test/mcp', {
    method: 'POST', body: b, headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }
  });
  let cur: Awaited<ReturnType<typeof loadCurriculum>>;
  before(async () => { cur = await loadCurriculum(manifestText, texts); });

  test('every real tool response is within the documented limit', async () => {
    const h = createHandler(cur);
    let largest = 0;
    for (const lang of LANGS) for (const name of TOOL_NAMES) {
      const r = await h(req(body(1, name, name === 'get_lesson' ? { lang, lessonId: '1.9' } : { lang })));
      const n = (await r.arrayBuffer()).byteLength;
      largest = Math.max(largest, n);
    }
    assert.ok(largest <= MAX_RESPONSE_BYTES, `largest response ${largest} bytes`);
    assert.ok(largest > 10_000, 'the check measured real payloads');
  });

  test('boundary: exactly at the limit passes, one byte over is replaced by a JSON-RPC error for the same id', async () => {
    const b = body(7, 'get_quiz', { lang: 'de' });
    const full = new Uint8Array(await (await createHandler(cur)(req(b))).arrayBuffer());
    // the full response contains the data twice (content text and structuredContent)
    const doc = JSON.parse(new TextDecoder().decode(full));
    assert.ok(doc.result.content[0].text.length > 0 && doc.result.structuredContent.questions.length > 0);

    const at = await createHandler(cur, { maxResponseBytes: full.byteLength })(req(b));
    assert.deepEqual(new Uint8Array(await at.arrayBuffer()), full, 'at the limit: unchanged');

    const over = await createHandler(cur, { maxResponseBytes: full.byteLength - 1 })(req(b));
    const overText = await over.text();
    const err = JSON.parse(overText);
    assert.equal(err.id, 7);
    assert.equal(err.error.code, -32000);
    assert.match(err.error.message, new RegExp(`larger than ${full.byteLength - 1} bytes`));
    assert.equal(err.result, undefined, 'no partial data');
    assert.ok(new TextEncoder().encode(overText).byteLength < full.byteLength);
    assert.equal(over.headers.get('cache-control'), 'no-store');
  });

  test('the payload limit counts both content and structuredContent', async () => {
    const b = body(8, 'get_references', { lang: 'en' });
    const full = new Uint8Array(await (await createHandler(cur)(req(b))).arrayBuffer());
    const payload = new TextEncoder().encode(JSON.stringify((JSON.parse(new TextDecoder().decode(full))).result.structuredContent)).byteLength;
    assert.ok(full.byteLength > 2 * payload, `response ${full.byteLength} bytes vs payload ${payload}`);
    // a limit between payload size and full size must reject: the old per-payload check would have passed it
    const r = await createHandler(cur, { maxResponseBytes: payload + 1 })(req(b));
    assert.equal(JSON.parse(await r.text()).error.code, -32000);
  });
});
