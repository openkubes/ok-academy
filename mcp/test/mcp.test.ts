// End-to-end tests with the official MCP client against the Node.js adapter and the Worker adapter.
// Expected values are read independently from ../dist, never from the server's own embedded copy.
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Server } from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { start } from '../src/node/server.js';
import worker from '../src/worker/index.js';
import { loadCurriculum, IntegrityError, TOOL_NAMES, MAX_REQUEST_BYTES, MAX_RESPONSE_BYTES, createHandler } from '../src/core/index.js';
import { connect as netConnect } from 'node:net';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'dist');
const manifestText = readFileSync(join(DIST, 'manifest.json'), 'utf8');
const manifest = JSON.parse(manifestText);
const texts: Record<string, string> = { en: readFileSync(join(DIST, 'academy.en.json'), 'utf8'), de: readFileSync(join(DIST, 'academy.de.json'), 'utf8') };
const dist: Record<string, any> = { en: JSON.parse(texts.en), de: JSON.parse(texts.de) };
const LANGS = ['en', 'de'] as const;

type CallResult = { isError?: boolean; content: { type: string; text: string }[]; structuredContent?: any };

async function connect(url: string, fetchImpl?: typeof fetch) {
  const client = new Client({ name: 'academy-test', version: '0.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(url), fetchImpl ? { fetch: fetchImpl } : undefined));
  return client;
}
async function call(client: Client, name: string, args: Record<string, unknown>): Promise<CallResult> {
  return (await client.callTool({ name, arguments: args })) as CallResult;
}
async function data(client: Client, name: string, args: Record<string, unknown>) {
  const r = await call(client, name, args);
  assert.ok(!r.isError, `${name} ${JSON.stringify(args)} failed: ${r.content?.[0]?.text}`);
  assert.deepEqual(JSON.parse(r.content[0].text), r.structuredContent, 'text and structuredContent agree');
  return r.structuredContent;
}

function suite(label: string, setup: () => Promise<{ client: Client; close: () => Promise<void> }>) {
  describe(label, () => {
    let client: Client;
    let close: () => Promise<void>;
    const logs: unknown[] = [];
    const orig = { log: console.log, error: console.error, warn: console.warn, info: console.info };
    before(async () => {
      ({ client, close } = await setup());
      for (const k of Object.keys(orig) as (keyof typeof orig)[]) console[k] = (...a: unknown[]) => { logs.push(a); };
    });
    after(async () => {
      Object.assign(console, orig);
      await client.close();
      await close();
    });

    test('initialize: server info, tools capability and instructions', () => {
      assert.equal(client.getServerVersion()?.name, 'openkubes-academy');
      assert.ok(client.getServerCapabilities()?.tools);
      assert.match(client.getInstructions() ?? '', /Never invent commands/);
    });

    test('tools/list: exactly the nine tools, all read-only and strict', async () => {
      const { tools } = await client.listTools();
      assert.deepEqual(tools.map(t => t.name).sort(), [...TOOL_NAMES].sort());
      for (const t of tools) {
        assert.equal(t.annotations?.readOnlyHint, true, t.name);
        assert.equal(t.annotations?.destructiveHint, false, t.name);
        assert.equal(t.annotations?.idempotentHint, true, t.name);
        assert.equal(t.annotations?.openWorldHint, false, t.name);
        assert.equal((t.inputSchema as any).additionalProperties, false, `${t.name} rejects unknown arguments`);
        assert.deepEqual((t.inputSchema as any).properties.lang.enum, ['de', 'en'].filter(l => (t.inputSchema as any).properties.lang.enum.includes(l)));
      }
    });

    for (const lang of LANGS) {
      const b = () => dist[lang];
      test(`${lang}: get_curriculum_info matches dist and manifest`, async () => {
        const r = await data(client, 'get_curriculum_info', { lang });
        assert.equal(r.curriculum, '0.2.1');
        assert.equal(r.lang, lang);
        assert.deepEqual(r.versions, b().versions);
        assert.deepEqual(r.maturityLevels, b().maturityLevels);
        assert.equal(r.releaseBinding, b().releaseBinding);
        assert.equal(r.counts.lessons, b().chapters.flatMap((c: any) => c.lessons ?? []).length);
        assert.equal(r.counts.flashcards, b().practice.cards.length);
        assert.equal(r.counts.actions, b().contracts.actions.length);
        assert.equal(r.integrity.bundles[`academy.${lang}.json`], manifest.files[`academy.${lang}.json`].sha256);
      });

      test(`${lang}: list_chapters matches dist`, async () => {
        const r = await data(client, 'list_chapters', { lang });
        assert.equal(r.chapters.length, b().chapters.length);
        r.chapters.forEach((c: any, i: number) => {
          const d = b().chapters[i];
          assert.deepEqual([c.n, c.id, c.status, c.title], [d.n, d.id, d.status, d.title]);
          assert.deepEqual(c.objectives, d.objectives);
          assert.deepEqual(c.lessons, (d.lessons ?? []).map((l: any) => ({ id: l.id, title: l.title, minutes: l.minutes })));
        });
      });

      test(`${lang}: get_lesson returns every lesson verbatim`, async () => {
        for (const c of b().chapters) for (const l of c.lessons ?? []) {
          const r = await data(client, 'get_lesson', { lang, lessonId: l.id });
          assert.equal(r.lesson.markdown, l.markdown, l.id);
          assert.deepEqual([r.lesson.title, r.lesson.minutes, r.lesson.sources], [l.title, l.minutes, l.sources]);
          assert.deepEqual(r.chapter, { n: c.n, id: c.id, title: c.title });
          assert.deepEqual(r.references, l.sources.map((s: string) => b().sources.find((x: any) => x.id === s)));
        }
      });

      test(`${lang}: get_flashcards, get_quiz and get_scenario match dist`, async () => {
        const p = b().practice;
        assert.deepEqual((await data(client, 'get_flashcards', { lang })).cards, p.cards);
        assert.deepEqual((await data(client, 'get_flashcards', { lang, chapter: 1 })).cards, p.cards.filter((c: any) => c.chapter === 1));
        assert.deepEqual((await data(client, 'get_flashcards', { lang, chapter: 5 })).cards, [], 'placeholder chapter has no cards');
        assert.deepEqual((await data(client, 'get_quiz', { lang })).questions, p.quiz);
        assert.deepEqual((await data(client, 'get_quiz', { lang, chapter: 0 })).questions, p.quiz.filter((q: any) => q.chapter === 0));
        assert.deepEqual((await data(client, 'get_quiz', { lang, questionId: p.quiz[3].id })).questions, [p.quiz[3]]);
        assert.deepEqual((await data(client, 'get_scenario', { lang })).scenarios, p.scenarios.map((s: any) => ({ id: s.id, chapter: s.chapter, title: s.title })));
        for (const s of p.scenarios) assert.deepEqual((await data(client, 'get_scenario', { lang, scenarioId: s.id })).scenario, s);
      });

      test(`${lang}: get_action_contract returns contracts and mappings exactly as recorded`, async () => {
        const c = b().contracts;
        const list = await data(client, 'get_action_contract', { lang });
        assert.deepEqual(list.adapters, c.adapters);
        assert.deepEqual(list.actions.map((a: any) => a.id), c.actions.map((a: any) => a.id));
        let make = 0;
        for (const a of c.actions) {
          const r = await data(client, 'get_action_contract', { lang, actionId: a.id });
          assert.deepEqual(r.action, a, a.id);
          if (r.action.commands['make-oklab']?.verified && r.action.commands['make-oklab']?.command) make++;
          assert.equal(r.action.commands['ok-cli']?.command ?? null, null, `${a.id}: no ok-cli mapping`);
        }
        assert.equal(make, 19, '19 verified Make mappings');
      });

      test(`${lang}: get_maturity and get_references match dist`, async () => {
        const m = await data(client, 'get_maturity', { lang });
        assert.deepEqual([m.capabilities, m.releases, m.labLevels, m.maturityLevels, m.releaseBinding],
          [b().capabilities, b().releases, b().labLevels, b().maturityLevels, b().releaseBinding]);
        assert.deepEqual((await data(client, 'get_references', { lang })).sources, b().sources);
        const ids = [b().sources[2].id, b().sources[0].id];
        assert.deepEqual((await data(client, 'get_references', { lang, sourceIds: ids })).sources, ids.map(i => b().sources.find((s: any) => s.id === i)));
      });
    }

    test('default language is English', async () => {
      assert.equal((await data(client, 'get_lesson', { lessonId: '0.1' })).lesson.markdown, dist.en.chapters[0].lessons[0].markdown);
    });

    test('pinned curriculum version is accepted', async () => {
      assert.equal((await data(client, 'list_chapters', { lang: 'de', curriculumVersion: '0.2.1' })).curriculum, '0.2.1');
    });

    const negatives: [string, Record<string, unknown>, RegExp][] = [
      ['list_chapters', { lang: 'fr' }, /lang/],
      ['list_chapters', { lang: 'EN' }, /lang/],
      ['get_curriculum_info', { curriculumVersion: '0.2.0' }, /curriculumVersion/],
      ['get_curriculum_info', { curriculumVersion: '9.9.9' }, /curriculumVersion/],
      ['get_lesson', { lang: 'en', lessonId: '9.9' }, /Unknown lessonId "9\.9"\. Known: 0\.1/],
      ['get_lesson', { lang: 'en' }, /lessonId/],
      ['get_lesson', { lang: 'en', lessonId: '../etc/passwd' }, /lessonId/],
      ['get_lesson', { lang: 'en', lessonId: '0.1', extra: true }, /Unrecognized key/],
      ['get_flashcards', { lang: 'de', chapter: 42 }, /chapter/],
      ['get_flashcards', { lang: 'de', chapter: 1.5 }, /chapter/],
      ['get_flashcards', { lang: 'de', chapter: '1' }, /chapter/],
      ['get_quiz', { lang: 'en', questionId: 'q999' }, /Unknown questionId "q999"/],
      ['get_scenario', { lang: 'en', scenarioId: 's99' }, /Unknown scenarioId "s99"/],
      ['get_action_contract', { lang: 'en', actionId: 'kubectl-delete' }, /Unknown actionId "kubectl-delete"/],
      ['get_references', { lang: 'en', sourceIds: ['nope'] }, /Unknown sourceIds: nope/],
      ['get_references', { lang: 'en', sourceIds: [] }, /sourceIds/]
    ];
    for (const [name, args, re] of negatives) {
      test(`rejects ${name} ${JSON.stringify(args)}`, async () => {
        const r = await call(client, name, args);
        assert.equal(r.isError, true);
        assert.match(r.content[0].text, re);
      });
    }

    test('rejects an unknown tool', async () => {
      const r = await call(client, 'run_shell', {});
      assert.equal(r.isError, true);
      assert.match(r.content[0].text, /Tool run_shell not found/);
    });

    test('the application logs nothing while serving requests', () => {
      assert.deepEqual(logs, []);
    });
  });
}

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
    assert.deepEqual(await (await fetch(`${node.url}/healthz`)).json(), { status: 'ok', server: 'openkubes-academy', curriculum: '0.2.1' });
  });
});

// --- Manifest integrity --------------------------------------------------------------------------
describe('manifest integrity', () => {
  test('the real bundles pass', async () => {
    const c = await loadCurriculum(manifestText, texts);
    assert.deepEqual(c.languages, ['de', 'en']);
    assert.equal(c.version, '0.2.1');
    assert.ok(Object.isFrozen(c.bundles.en.chapters[0]), 'content is immutable');
  });
  const cases: [string, () => [string, Record<string, string>]][] = [
    ['one changed byte', () => [manifestText, { ...texts, de: texts.de.replace('OpenKubes', 'OpenKubez') }]],
    ['same length, different content', () => [manifestText, { ...texts, en: texts.en.replace('"0.2.1"', '"0.2.2"') }]],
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
