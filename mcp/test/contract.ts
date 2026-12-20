// Shared MCP contract suite: initialize, tools/list and tools/call for every tool in EN and DE, compared with
// dist/ read independently, plus negative cases. Used for the Node.js adapter, the in-process Worker adapter
// and the real workerd runtime.
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { TOOL_NAMES } from '../src/core/index.js';

export const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'dist');
export const manifestText = readFileSync(join(DIST, 'manifest.json'), 'utf8');
export const manifest = JSON.parse(manifestText);
export const texts: Record<string, string> = { en: readFileSync(join(DIST, 'academy.en.json'), 'utf8'), de: readFileSync(join(DIST, 'academy.de.json'), 'utf8') };
export const dist: Record<string, any> = { en: JSON.parse(texts.en), de: JSON.parse(texts.de) };
export const LANGS = ['en', 'de'] as const;

export type CallResult = { isError?: boolean; content: { type: string; text: string }[]; structuredContent?: any };

export async function connect(url: string, fetchImpl?: typeof fetch) {
  const client = new Client({ name: 'academy-test', version: '0.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(url), fetchImpl ? { fetch: fetchImpl } : undefined));
  return client;
}
export async function call(client: Client, name: string, args: Record<string, unknown>): Promise<CallResult> {
  return (await client.callTool({ name, arguments: args })) as CallResult;
}
export async function data(client: Client, name: string, args: Record<string, unknown>) {
  const r = await call(client, name, args);
  assert.ok(!r.isError, `${name} ${JSON.stringify(args)} failed: ${r.content?.[0]?.text}`);
  assert.deepEqual(JSON.parse(r.content[0].text), r.structuredContent, 'text and structuredContent agree');
  return r.structuredContent;
}

export function suite(label: string, setup: () => Promise<{ client: Client; close: () => Promise<void> }>) {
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
        assert.equal(r.curriculum, '0.3.0');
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
        const ok: string[] = [];
        for (const a of c.actions) {
          const r = await data(client, 'get_action_contract', { lang, actionId: a.id });
          assert.deepEqual(r.action, a, a.id);
          if (r.action.commands['make-oklab']?.verified && r.action.commands['make-oklab']?.command) make++;
          if (r.action.commands['ok-cli']?.command) ok.push(a.id);
        }
        assert.equal(make, 19, '19 verified Make mappings');
        assert.deepEqual(ok.sort(), ['destroy', 'lifecycle-status', 'mgmt-bootstrap', 'mgmt-destroy', 'mgmt-init', 'mgmt-status', 'upgrade', 'wl-bootstrap', 'wl-init'], 'ok-cli v1.2.0 mappings');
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
      assert.equal((await data(client, 'list_chapters', { lang: 'de', curriculumVersion: '0.3.0' })).curriculum, '0.3.0');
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
      // `wrangler dev` (local Workers runtime) prints its own access line per request; that is the local tool, not
      // the application. Anything else, including any console output of the Worker, fails the test.
      const access = /^\[wrangler:info\] (GET|HEAD|POST|PUT|DELETE|OPTIONS|PATCH) \S+ \d{3} /;
      assert.deepEqual(logs.filter(a => !(Array.isArray(a) && a.length === 1 && typeof a[0] === 'string' && access.test(a[0]))), []);
    });
  });
}
